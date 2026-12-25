import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { AssistantTask, Task, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { dateTime } from '../../core/format';
import { Button, Drawer, Field, Input, Select, Textarea, useConfirm, useToast } from '../../components/ui';
import { CrmLinkFields, linkBody, toLinkForm, type LinkForm } from './CrmLinkFields';

type Form = LinkForm & { title: string; description: string; status: string; priority: string; due_date: string; assigned_to: string };

/** Create or edit a task. The person who received it can only change its status. */
export function TaskDrawer({ task, dueDate, draft, onClose }: { task: Task | 'new' | null; dueDate?: string; draft?: AssistantTask; onClose: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { user, can } = useAuth();
  const meta = useMeta().data;
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const current = task === 'new' ? null : task;
  const editable = !current || current.can_edit;

  useEffect(() => {
    setErrors({});
    setForm(!task ? null : {
      title: current?.title ?? draft?.title ?? '', description: current?.description ?? '', status: current?.status ?? 'todo', priority: current?.priority ?? draft?.priority ?? 'normal',
      due_date: current?.due_date ?? draft?.due_date ?? dueDate ?? '', assigned_to: String(current ? current.assigned_to?.id ?? '' : user?.id ?? ''), ...toLinkForm(current, params),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);
  const up = (patch: Partial<Form>) => setForm((f) => f && { ...f, ...patch });

  const done = (message: string) => {
    qc.invalidateQueries({ queryKey: ['admin', 'planning'] });
    toast(message);
    onClose();
  };
  const save = useMutation({
    mutationFn: () => {
      const f = form!;
      const body = !editable ? { status: f.status } : {
        title: f.title, description: f.description || null, status: f.status, priority: f.priority, due_date: f.due_date || null,
        assigned_to: f.assigned_to ? Number(f.assigned_to) : null, ...(can('crm.view') ? linkBody(f) : {}),
      };
      return current ? api.put<Wrapped<Task>>(`admin/tasks/${current.id}`, body) : api.post<Wrapped<Task>>('admin/tasks', body);
    },
    onSuccess: () => done(t('common.saved')),
    onError: (e) => { if (e instanceof ApiError) setErrors(e.errors); toast((e as Error).message, 'error'); },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`admin/tasks/${current!.id}`),
    onSuccess: () => done(t('common.deleted')),
    onError: (e) => toast((e as Error).message, 'error'),
  });

  const users = meta?.users ?? [];
  const absent = current?.assigned_to && !users.some((u) => u.id === current.assigned_to!.id) ? current.assigned_to : null;
  return (
    <Drawer open={!!task && !!form} onClose={onClose} width="max-w-xl" title={current ? current.title : t('planning.new_task')}
      footer={
        <>
          {current?.can_edit && (
            <Button variant="ghost" className="me-auto text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} loading={remove.isPending}
              onClick={async () => { if (await confirm({ title: t('planning.delete_task'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button>
          )}
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" loading={save.isPending} disabled={!form?.title.trim()} onClick={() => save.mutate()}>{t('common.save')}</Button>
        </>
      }>
      {form && (
        <form onSubmit={(e) => { e.preventDefault(); if (form.title.trim()) save.mutate(); }}>
          {!editable && <p className="mb-4 rounded-md bg-sand-light/60 p-3 text-[13px] dark:bg-night-3">{t('planning.status_only', { name: current?.created_by?.name ?? '—' })}</p>}
          {current && (
            <Field label={t('planning.fields.status')} className="mb-4" error={errors.status?.[0]}>
              <Select value={form.status} onChange={(e) => up({ status: e.target.value })}>
                {(meta?.planning.task_statuses ?? [form.status]).map((s) => <option key={s} value={s}>{label('task_status', s)}</option>)}
              </Select>
            </Field>
          )}
          <fieldset disabled={!editable} className="grid gap-4 sm:grid-cols-2">
            <Field label={t('planning.fields.title')} required className="sm:col-span-2" error={errors.title?.[0]}>
              <Input data-autofocus value={form.title} maxLength={190} dir="auto" onChange={(e) => up({ title: e.target.value })} placeholder={t('planning.task_placeholder')} />
            </Field>
            <Field label={t('planning.fields.assigned_to')} error={errors.assigned_to?.[0]}>
              <Select value={form.assigned_to} onChange={(e) => up({ assigned_to: e.target.value })}>
                <option value="">{t('planning.nobody')}</option>
                {absent && <option value={absent.id}>{absent.name}</option>}
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </Select>
            </Field>
            <Field label={t('planning.fields.due_date')} error={errors.due_date?.[0]}><Input type="date" value={form.due_date} onChange={(e) => up({ due_date: e.target.value })} /></Field>
            <Field label={t('planning.fields.priority')} error={errors.priority?.[0]}>
              <Select value={form.priority} onChange={(e) => up({ priority: e.target.value })}>
                {(meta?.planning.priorities ?? [form.priority]).map((p) => <option key={p} value={p}>{label('task_priority', p)}</option>)}
              </Select>
            </Field>
            <span className="hidden sm:block" />
            <CrmLinkFields form={form} record={current} onChange={up} />
            <Field label={t('planning.fields.description')} className="sm:col-span-2" error={errors.description?.[0]}>
              <Textarea rows={5} dir="auto" value={form.description} onChange={(e) => up({ description: e.target.value })} />
            </Field>
          </fieldset>
          {current && <p className="mt-4 text-[12px] text-taupe dark:text-ivory/50">{t('planning.created_by', { name: current.created_by?.name ?? '—', date: dateTime(current.created_at, locale) })}</p>}
          <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
        </form>
      )}
    </Drawer>
  );
}
