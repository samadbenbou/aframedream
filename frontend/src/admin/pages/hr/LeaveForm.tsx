import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { useT, useEnumLabel } from '../../core/i18n';
import { useMeta } from '../../core/meta';
import { Button, Checkbox, Field, Input, Modal, Select, Textarea, useToast } from '../../components/ui';

/** This year and the ones around it: leave is counted by year. */
export function YearSelect({ value, onChange, years }: { value: number; onChange: (y: number) => void; years: number[] }) {
  const { t } = useT();
  return <Select className="w-auto" value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={t('hr.year')}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</Select>;
}

/** Ask for leave: for oneself, or for someone of the team when `people` is given. */
export function LeaveForm({ people, onClose, onSaved }: { people?: Array<{ id: number; full_name: string }>; onClose: () => void; onSaved: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const meta = useMeta().data;
  const toast = useToast();
  const [f, setF] = useState({ team_member_id: '', type: 'annual', starts_on: '', ends_on: '', reason: '', approved: true });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const up = (p: Partial<typeof f>) => setF((v) => ({ ...v, ...p }));
  const save = useMutation({
    mutationFn: () => {
      const body = { type: f.type, starts_on: f.starts_on, ends_on: f.ends_on, reason: f.reason || null };
      return people ? api.post('admin/leave-requests', { ...body, team_member_id: Number(f.team_member_id), approved: f.approved }) : api.post('admin/my-space/leave', body);
    },
    onSuccess: () => { toast(t('common.saved')); onSaved(); },
    onError: (e) => { if (e instanceof ApiError) setErrors(e.errors); toast((e as Error).message, 'error'); },
  });
  return (
    <Modal open onClose={onClose} title={t(people ? 'hr.record_leave' : 'hr.ask_leave')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} disabled={!f.starts_on || !f.ends_on || (!!people && !f.team_member_id)} onClick={() => save.mutate()}>{t(people ? 'common.save' : 'hr.send_request')}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {people && <Field label={t('hr.person')} required className="sm:col-span-2"><Select value={f.team_member_id} onChange={(e) => up({ team_member_id: e.target.value })}><option value="">—</option>{people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</Select></Field>}
        <Field label={t('hr.leave_type')} className="sm:col-span-2"><Select value={f.type} onChange={(e) => up({ type: e.target.value })}>{meta?.hr.leave_types.map((x) => <option key={x} value={x}>{label('leave_type', x)}</option>)}</Select></Field>
        <Field label={t('hr.first_day')} required error={errors.starts_on?.[0]}><Input type="date" value={f.starts_on} onChange={(e) => up({ starts_on: e.target.value, ...(f.ends_on < e.target.value ? { ends_on: e.target.value } : {}) })} /></Field>
        <Field label={t('hr.last_day')} required error={errors.ends_on?.[0]}><Input type="date" min={f.starts_on} value={f.ends_on} onChange={(e) => up({ ends_on: e.target.value })} /></Field>
        <Field label={t('hr.reason')} className="sm:col-span-2" hint={t('hr.days_hint')}><Textarea rows={3} dir="auto" maxLength={2000} value={f.reason} onChange={(e) => up({ reason: e.target.value })} /></Field>
        {people && <Checkbox className="sm:col-span-2" label={t('hr.approve_now')} checked={f.approved} onChange={(v) => up({ approved: v })} />}
      </div>
    </Modal>
  );
}
