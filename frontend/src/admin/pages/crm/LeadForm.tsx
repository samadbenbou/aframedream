import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { LOCALES, LOCALE_META } from '@/lib/locales';
import type { Lead, Wrapped } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useMeta } from '../../core/meta';
import { Button, CityInput, Drawer, Field, Input, PhoneInput, Select, Textarea, useToast } from '../../components/ui';

const schema = z.object({
  type: z.enum(['client', 'investor']),
  source: z.string().min(1),
  status: z.string().min(1),
  full_name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().optional(),
  country: z.string().optional(),
  city: z.string().optional(),
  locale: z.string(),
  service_id: z.string().optional(),
  project_location: z.string().optional(),
  budget_range: z.string().optional(),
  investment_interest: z.string().optional(),
  message: z.string().optional(),
  assigned_to: z.string().optional(),
  preferred_meeting_at: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

export function LeadForm({ open, onClose, lead, onSaved }: { open: boolean; onClose: () => void; lead?: Lead | null; onSaved?: (l: Lead) => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const meta = useMeta().data;
  const toast = useToast();
  const qc = useQueryClient();
  const { register, handleSubmit, reset, watch, setValue, setError, formState } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (!open) return;
    reset({
      type: lead?.type ?? 'client', source: lead?.source ?? 'manual', status: lead?.status ?? 'new', full_name: lead?.full_name ?? '',
      email: lead?.email ?? '', phone: lead?.phone ?? '', country: lead?.country ?? 'MA', city: lead?.city ?? '', locale: lead?.locale ?? 'fr',
      service_id: lead?.service?.id ? String(lead.service.id) : '', project_location: lead?.project_location ?? '', budget_range: lead?.budget_range ?? '',
      investment_interest: lead?.investment_interest ?? '', message: lead?.message ?? '', assigned_to: lead?.assigned_to?.id ? String(lead.assigned_to.id) : '',
      preferred_meeting_at: lead?.preferred_meeting_at ? lead.preferred_meeting_at.slice(0, 16) : '',
    });
  }, [open, lead, reset]);

  const type = watch('type');
  const budgets = type === 'investor' ? meta?.budget_options : meta?.contact_budget_options;

  const save = useMutation({
    mutationFn: (v: FormValues) => {
      const body = {
        ...v,
        service_id: v.service_id ? Number(v.service_id) : null,
        assigned_to: v.assigned_to ? Number(v.assigned_to) : null,
        preferred_meeting_at: v.preferred_meeting_at || null,
      };
      return lead ? api.put<Wrapped<Lead>>(`admin/leads/${lead.id}`, body) : api.post<Wrapped<Lead>>('admin/leads', body);
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'leads'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      toast(lead ? t('common.saved') : t('leads.created'));
      onSaved?.(res.data);
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) Object.entries(e.errors).forEach(([k, msgs]) => setError(k as keyof FormValues, { message: msgs[0] }));
      else toast((e as Error).message, 'error');
    },
  });

  const err = (k: keyof FormValues) => formState.errors[k]?.message as string | undefined;

  return (
    <Drawer open={open} onClose={onClose} title={lead ? t('leads.edit_title', { name: lead.full_name }) : t('leads.new')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={handleSubmit((v) => save.mutate(v))}>{t('common.save')}</Button></>}>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit((v) => save.mutate(v))}>
        <Field label={t('leads.fields.type')}><Select {...register('type')}>{(meta?.lead.types ?? ['client', 'investor']).map((x) => <option key={x} value={x}>{label('lead_type', x)}</option>)}</Select></Field>
        <Field label={t('leads.fields.source')}><Select {...register('source')}>{(meta?.lead.sources ?? ['manual']).map((x) => <option key={x} value={x}>{label('lead_source', x)}</option>)}</Select></Field>
        <Field label={t('leads.fields.full_name')} required error={err('full_name')} className="sm:col-span-2"><Input {...register('full_name')} invalid={!!err('full_name')} /></Field>
        <Field label={t('leads.fields.email')} required error={err('email')}><Input type="email" dir="ltr" {...register('email')} invalid={!!err('email')} /></Field>
        <Field label={t('leads.fields.country')}><Select {...register('country')}><option value="">—</option>{meta?.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
        <Field label={t('leads.fields.phone')} error={err('phone')}><PhoneInput value={watch('phone') ?? ''} onChange={(v) => setValue('phone', v, { shouldDirty: true })} country={watch('country')} /></Field>
        <Field label={t('leads.fields.city')}><CityInput country={watch('country')} {...register('city')} /></Field>
        <Field label={t('leads.fields.locale')}><Select {...register('locale')}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select></Field>
        <Field label={t('leads.fields.status')}><Select {...register('status')}>{(meta?.lead.statuses ?? []).map((s) => <option key={s} value={s}>{label('lead_status', s)}</option>)}</Select></Field>
        <Field label={t('leads.fields.service')}><Select {...register('service_id')}><option value="">—</option>{meta?.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</Select></Field>
        <Field label={t('leads.fields.budget')}><Select {...register('budget_range')}><option value="">—</option>{budgets?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select></Field>
        {type === 'investor' && (
          <Field label={t('leads.fields.investment_interest')}><Select {...register('investment_interest')}><option value="">—</option>{meta?.investment_interests.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select></Field>
        )}
        <Field label={t('leads.fields.project_location')}><CityInput {...register('project_location')} /></Field>
        <Field label={t('leads.fields.assigned_to')}><Select {...register('assigned_to')}><option value="">{t('leads.unassigned')}</option>{meta?.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
        <Field label={t('leads.fields.preferred_meeting_at')}><Input type="datetime-local" {...register('preferred_meeting_at')} /></Field>
        <Field label={t('leads.fields.message')} className="sm:col-span-2"><Textarea rows={5} {...register('message')} /></Field>
      </form>
    </Drawer>
  );
}
