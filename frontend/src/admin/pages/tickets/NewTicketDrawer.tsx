import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { LOCALE_META, LOCALES } from '@/lib/locales';
import type { Ticket, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useMeta } from '../../core/meta';
import { BADGES_KEY } from '../../core/badges';
import { Button, Drawer, Field, Input, Select, Textarea, useToast } from '../../components/ui';
import { useClientOptions } from '../crm/ClientProjects';

/** A ticket opened by staff, for a client who phoned or wrote elsewhere. */
export function NewTicketDrawer({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { user } = useAuth();
  const meta = useMeta().data;
  const clients = useClientOptions().data ?? [];
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [f, setF] = useState({ client_id: params.get('client_id') ?? '', name: '', email: '', phone: '', locale: 'fr', subject: '', message: '', category: 'question', priority: 'normal', assigned_to: String(user?.id ?? '') });
  const up = (patch: Partial<typeof f>) => setF((v) => ({ ...v, ...patch }));
  const client = clients.find((c) => String(c.id) === f.client_id);
  // The client's own details are used where the fields are left empty.
  const contact = { name: f.name || client?.display_name || '', email: f.email || client?.email || '', phone: f.phone || client?.phone || '' };
  const save = useMutation({
    mutationFn: () => api.post<Wrapped<Ticket>>('admin/tickets', {
      ...f, name: contact.name, email: contact.email || null, phone: contact.phone || null,
      client_id: f.client_id ? Number(f.client_id) : null, assigned_to: f.assigned_to ? Number(f.assigned_to) : null,
    }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['admin', 'tickets'] });
      qc.invalidateQueries({ queryKey: BADGES_KEY });
      toast(t('tickets.created', { reference: r.data.reference }));
      navigate(`/admin/tickets/${r.data.id}`);
    },
    onError: (e) => { if (e instanceof ApiError) setErrors(e.errors); toast((e as Error).message, 'error'); },
  });
  return (
    <Drawer open onClose={onClose} width="max-w-xl" title={t('tickets.new')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} disabled={!contact.name.trim() || !f.subject.trim() || !f.message.trim()} onClick={() => save.mutate()}>{t('common.save')}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('tickets.fields.client')} className="sm:col-span-2" error={errors.client_id?.[0]}>
          <Select value={f.client_id} onChange={(e) => up({ client_id: e.target.value })}>
            <option value="">{t('tickets.not_a_client')}</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.display_name}</option>)}
          </Select>
        </Field>
        <Field label={t('tickets.fields.name')} required className="sm:col-span-2" error={errors.name?.[0]}><Input value={f.name} maxLength={120} placeholder={client?.display_name} onChange={(e) => up({ name: e.target.value })} /></Field>
        <Field label={t('tickets.fields.phone')} error={errors.phone?.[0]}><Input dir="ltr" value={f.phone} maxLength={40} placeholder={client?.phone ?? ''} onChange={(e) => up({ phone: e.target.value })} /></Field>
        <Field label={t('tickets.fields.email')} error={errors.email?.[0]}><Input type="email" dir="ltr" value={f.email} placeholder={client?.email ?? ''} onChange={(e) => up({ email: e.target.value })} /></Field>
        <Field label={t('tickets.fields.subject')} required className="sm:col-span-2" error={errors.subject?.[0]}><Input value={f.subject} maxLength={190} dir="auto" onChange={(e) => up({ subject: e.target.value })} /></Field>
        <Field label={t('tickets.fields.message')} required hint={t('tickets.message_hint')} className="sm:col-span-2" error={errors.message?.[0]}><Textarea rows={5} value={f.message} maxLength={5000} dir="auto" onChange={(e) => up({ message: e.target.value })} /></Field>
        <Field label={t('tickets.fields.category')}><Select value={f.category} onChange={(e) => up({ category: e.target.value })}>{meta?.ticket.categories.map((c) => <option key={c} value={c}>{label('ticket_category', c)}</option>)}</Select></Field>
        <Field label={t('tickets.fields.priority')}><Select value={f.priority} onChange={(e) => up({ priority: e.target.value })}>{meta?.planning.priorities.map((c) => <option key={c} value={c}>{label('task_priority', c)}</option>)}</Select></Field>
        <Field label={t('tickets.fields.assigned_to')}><Select value={f.assigned_to} onChange={(e) => up({ assigned_to: e.target.value })}><option value="">{t('planning.nobody')}</option>{meta?.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
        <Field label={t('tickets.fields.locale')}><Select value={f.locale} onChange={(e) => up({ locale: e.target.value })}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select></Field>
      </div>
    </Drawer>
  );
}
