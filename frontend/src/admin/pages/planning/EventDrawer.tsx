import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, Video } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { AssistantEvent, CalendarEvent, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useMeta } from '../../core/meta';
import { Button, Checkbox, Drawer, Field, Input, Select, Textarea, Toggle, buttonClass, useConfirm, useToast } from '../../components/ui';
import { CrmLinkFields, linkBody, toLinkForm, type LinkForm } from './CrmLinkFields';
import { dayOf, timeOf, toDate } from './dates';

type Form = LinkForm & {
  title: string; type: string; all_day: boolean; from: string; from_time: string; to: string; to_time: string;
  location: string; description: string; is_private: boolean; reminder: string; participants: number[];
};

const REMINDERS = [0, 10, 30, 60, 120, 1440, 10080];
const DAY_REMINDERS = [0, 1440, 2880, 10080];
const at = (day: string, time: string) => new Date(`${day}T${time || '00:00'}`);

/** start: day and optional time of a new event. draft: a new event that the assistant prepared. */
export function EventDrawer({ event, start, draft, onClose }: { event: CalendarEvent | 'new' | null; start?: { day: string; time?: string }; draft?: AssistantEvent; onClose: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { user, can } = useAuth();
  const meta = useMeta().data;
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const current = event === 'new' ? null : event;
  const editable = !current || current.can_edit;

  useEffect(() => {
    setErrors({});
    if (!event) return setForm(null);
    const from = current ? (current.all_day ? toDate(current.starts_at) : new Date(current.starts_at)) : draft ? new Date(draft.starts_at) : at(start?.day ?? dayOf(new Date()), start?.time ?? '10:00');
    const to = current ? (current.all_day ? toDate(current.ends_at) : new Date(current.ends_at)) : draft ? new Date(draft.ends_at) : new Date(from.getTime() + 3_600_000);
    const timed = !current?.all_day;
    setForm({
      title: current?.title ?? draft?.title ?? '', type: current?.type ?? draft?.kind ?? 'meeting', all_day: !timed,
      from: dayOf(from), from_time: timed ? timeOf(from) : '10:00', to: dayOf(to), to_time: timed ? timeOf(to) : '11:00',
      location: current?.location ?? draft?.location ?? '', description: current?.description ?? '', is_private: current?.is_private ?? false,
      reminder: String(current ? current.reminder_minutes ?? '' : 30), participants: current ? current.participants.map((p) => p.id) : user ? [user.id] : [],
      ...toLinkForm(current, params),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);
  const up = (patch: Partial<Form>) => setForm((f) => f && { ...f, ...patch });
  /** Moving the start moves the end, so the event keeps its length. */
  const moveStart = (patch: Partial<Pick<Form, 'from' | 'from_time'>>) => setForm((f) => {
    if (!f) return f;
    const next = { ...f, ...patch };
    const length = at(f.to, f.to_time).getTime() - at(f.from, f.from_time).getTime();
    const end = new Date(at(next.from, next.from_time).getTime() + Math.max(0, length));
    return Number.isNaN(end.getTime()) ? next : { ...next, to: dayOf(end), to_time: timeOf(end) };
  });

  const done = (message: string) => {
    qc.invalidateQueries({ queryKey: ['admin', 'planning'] });
    toast(message);
    onClose();
  };
  const save = useMutation({
    mutationFn: () => {
      const f = form!;
      const body = {
        title: f.title, type: f.type, all_day: f.all_day,
        starts_at: f.all_day ? f.from : at(f.from, f.from_time).toISOString(), ends_at: f.all_day ? f.to : at(f.to, f.to_time).toISOString(),
        location: f.location || null, description: f.description || null, is_private: f.is_private,
        reminder_minutes: f.reminder === '' ? null : Number(f.reminder), participant_ids: f.participants, ...(can('crm.view') ? linkBody(f) : {}),
      };
      return current ? api.put<Wrapped<CalendarEvent>>(`admin/calendar-events/${current.id}`, body) : api.post<Wrapped<CalendarEvent>>('admin/calendar-events', body);
    },
    onSuccess: () => done(t('common.saved')),
    onError: (e) => { if (e instanceof ApiError) setErrors(e.errors); toast((e as Error).message, 'error'); },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`admin/calendar-events/${current!.id}`),
    onSuccess: () => done(t('common.deleted')),
    onError: (e) => toast((e as Error).message, 'error'),
  });

  const users = meta?.users ?? [];
  const people = [...users, ...(current?.participants ?? []).filter((p) => !users.some((u) => u.id === p.id))];
  const reminders = form?.all_day ? DAY_REMINDERS : REMINDERS;
  const reminderOptions = form && form.reminder !== '' && !reminders.includes(Number(form.reminder)) ? [...reminders, Number(form.reminder)].sort((a, b) => a - b) : reminders;
  const reminderLabel = (m: number) => {
    if (m === 0) return t(form?.all_day ? 'planning.reminder.same_day' : 'planning.reminder.at_start');
    if (m % 10080 === 0) return t('planning.reminder.weeks', { n: m / 10080 });
    if (m % 1440 === 0) return t('planning.reminder.days', { n: m / 1440 });
    return m % 60 === 0 ? t('planning.reminder.hours', { n: m / 60 }) : t('planning.reminder.minutes', { n: m });
  };
  const complete = !!form && !!form.title.trim() && !!form.from && !!form.to && (form.all_day || (!!form.from_time && !!form.to_time));
  const ordered = !form || !complete || (form.all_day ? form.to >= form.from : at(form.to, form.to_time) >= at(form.from, form.from_time));

  return (
    <Drawer open={!!event && !!form} onClose={onClose} width="max-w-2xl" title={current ? current.title : t('planning.new_event')}
      footer={editable ? (
        <>
          {current && (
            <Button variant="ghost" className="me-auto text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} loading={remove.isPending}
              onClick={async () => { if (await confirm({ title: t('planning.delete_event'), message: t('planning.delete_event_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button>
          )}
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" loading={save.isPending} disabled={!complete || !ordered} onClick={() => save.mutate()}>{t('common.save')}</Button>
        </>
      ) : <Button onClick={onClose}>{t('common.close')}</Button>}>
      {form && (
        <form onSubmit={(e) => { e.preventDefault(); if (editable && complete && ordered) save.mutate(); }}>
          {current?.location?.startsWith('https://') && <a href={current.location} target="_blank" rel="noopener noreferrer" className={`${buttonClass('primary')} mb-5`}><Video className="h-4 w-4" />{t('booking.join')}</a>}
          <fieldset disabled={!editable} className="grid gap-4 sm:grid-cols-2">
            <Field label={t('planning.fields.title')} required className="sm:col-span-2" error={errors.title?.[0]}>
              <Input data-autofocus value={form.title} maxLength={190} dir="auto" onChange={(e) => up({ title: e.target.value })} placeholder={t('planning.event_placeholder')} />
            </Field>
            <Field label={t('planning.fields.type')}>
              <Select value={form.type} onChange={(e) => up({ type: e.target.value })}>
                {(meta?.planning.event_types ?? [form.type]).map((x) => <option key={x} value={x}>{label('event_type', x)}</option>)}
              </Select>
            </Field>
            <div className="flex items-end pb-2.5"><Toggle disabled={!editable} checked={form.all_day} onChange={(v) => up({ all_day: v, reminder: form.reminder === '' ? '' : v ? '1440' : '30' })} label={t('planning.all_day')} /></div>
            <Field label={t('planning.fields.from')} required error={errors.starts_at?.[0]}>
              <div className="flex gap-2">
                <Input type="date" value={form.from} aria-label={t('planning.fields.from')} onChange={(e) => moveStart({ from: e.target.value })} />
                {!form.all_day && <Input type="time" className="w-[118px] shrink-0" value={form.from_time} aria-label={t('planning.fields.from_time')} onChange={(e) => moveStart({ from_time: e.target.value })} />}
              </div>
            </Field>
            <Field label={t('planning.fields.to')} required error={!ordered ? t('planning.end_before_start') : errors.ends_at?.[0]}>
              <div className="flex gap-2">
                <Input type="date" value={form.to} min={form.from} aria-label={t('planning.fields.to')} onChange={(e) => up({ to: e.target.value })} />
                {!form.all_day && <Input type="time" className="w-[118px] shrink-0" value={form.to_time} aria-label={t('planning.fields.to_time')} onChange={(e) => up({ to_time: e.target.value })} />}
              </div>
            </Field>
            <Field label={t('planning.fields.location')} className="sm:col-span-2" error={errors.location?.[0]}><Input dir="auto" maxLength={190} value={form.location} onChange={(e) => up({ location: e.target.value })} /></Field>
            <Field label={t('planning.fields.participants')} className="sm:col-span-2" error={errors.participant_ids?.[0]}>
              <div className="grid max-h-44 gap-2 overflow-y-auto rounded-md border border-line bg-white p-3 sm:grid-cols-2 dark:border-night-3 dark:bg-night">
                {people.map((u) => <Checkbox key={u.id} disabled={!editable} label={u.name} checked={form.participants.includes(u.id)} onChange={(v) => up({ participants: v ? [...form.participants, u.id] : form.participants.filter((x) => x !== u.id) })} />)}
              </div>
            </Field>
            <div className="sm:col-span-2">
              <Toggle disabled={!editable} checked={form.is_private} onChange={(v) => up({ is_private: v })} label={t('planning.private')} />
              <p className="mt-1.5 text-[12px] text-taupe dark:text-ivory/50">{t(form.is_private ? 'planning.private_hint' : 'planning.shared_hint')}</p>
            </div>
            <Field label={t('planning.fields.reminder')} className="sm:col-span-2" hint={t('planning.reminder.hint')}>
              <Select value={form.reminder} onChange={(e) => up({ reminder: e.target.value })}>
                <option value="">{t('planning.reminder.none')}</option>
                {reminderOptions.map((m) => <option key={m} value={m}>{reminderLabel(m)}</option>)}
              </Select>
            </Field>
            <CrmLinkFields form={form} record={current} onChange={up} />
            <Field label={t('planning.fields.description')} className="sm:col-span-2" error={errors.description?.[0]}><Textarea rows={4} dir="auto" value={form.description} onChange={(e) => up({ description: e.target.value })} /></Field>
          </fieldset>
          {current?.created_by && <p className="mt-4 text-[12px] text-taupe dark:text-ivory/50">{t('planning.organiser', { name: current.created_by.name })}</p>}
          <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
        </form>
      )}
    </Drawer>
  );
}
