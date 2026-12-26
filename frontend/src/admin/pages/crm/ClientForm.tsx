import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { LOCALES, LOCALE_META } from '@/lib/locales';
import type { Client, Wrapped } from '@/lib/types';
import type { CardFields } from './readCard';
import { useT } from '../../core/i18n';
import { useMeta } from '../../core/meta';
import { Button, CityInput, Drawer, Field, Input, PhoneInput, Modal, Select, Textarea, useToast } from '../../components/ui';

const schema = z.object({
  type: z.enum(['individual', 'company']),
  name: z.string().trim().min(2),
  company_name: z.string().optional(),
  email: z.union([z.string().trim().email(), z.literal('')]).optional(),
  phone: z.string().optional(),
  country: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  ice: z.string().optional(),
  tax_id: z.string().optional(),
  locale: z.string(),
  notes: z.string().optional(),
});
type V = z.infer<typeof schema>;

/** Client create/edit form. `compact` renders inside a modal (quick-create from the document editor). */
export function ClientForm({ open, onClose, client, onSaved, compact, prefill }: { open: boolean; onClose: () => void; client?: Client | null; onSaved?: (c: Client) => void; compact?: boolean; prefill?: CardFields | null }) {
  const { t } = useT();
  const meta = useMeta().data;
  const toast = useToast();
  const qc = useQueryClient();
  const { register, handleSubmit, reset, watch, setValue, setError, formState } = useForm<V>({ resolver: zodResolver(schema) });
  useEffect(() => {
    if (open) reset({
      type: client?.type ?? (prefill?.company_name ? 'company' : 'individual'), name: client?.name ?? prefill?.name ?? '', company_name: client?.company_name ?? prefill?.company_name ?? '', email: client?.email ?? prefill?.email ?? '',
      phone: client?.phone ?? prefill?.phone ?? '', country: client?.country ?? 'MA', city: client?.city ?? prefill?.city ?? '', address: client?.address ?? prefill?.address ?? '', ice: client?.ice ?? prefill?.ice ?? '',
      tax_id: client?.tax_id ?? '', locale: client?.locale ?? 'fr', notes: client?.notes ?? '',
    });
  }, [open, client, prefill, reset]);
  const type = watch('type');
  const save = useMutation({
    mutationFn: (v: V) => (client ? api.put<Wrapped<Client>>(`admin/clients/${client.id}`, v) : api.post<Wrapped<Client>>('admin/clients', v)),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'clients'] });
      toast(client ? t('common.saved') : t('clients.created'));
      onSaved?.(res.data);
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) Object.entries(e.errors).forEach(([k, m]) => setError(k as keyof V, { message: m[0] }));
      else toast((e as Error).message, 'error');
    },
  });
  const err = (k: keyof V) => formState.errors[k]?.message as string | undefined;
  const fields = (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit((v) => save.mutate(v))}>
      <Field label={t('clients.fields.type')}><Select {...register('type')}><option value="individual">{t('enums.client_type.individual')}</option><option value="company">{t('enums.client_type.company')}</option></Select></Field>
      <Field label={t('clients.fields.locale')} hint={t('clients.locale_hint')}><Select {...register('locale')}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select></Field>
      <Field label={type === 'company' ? t('clients.fields.contact_name') : t('clients.fields.name')} required error={err('name')}><Input {...register('name')} invalid={!!err('name')} /></Field>
      {type === 'company' && <Field label={t('clients.fields.company_name')} error={err('company_name')}><Input {...register('company_name')} /></Field>}
      <Field label={t('clients.fields.email')} error={err('email')}><Input type="email" dir="ltr" {...register('email')} /></Field>
      <Field label={t('clients.fields.country')}><Select {...register('country')}><option value="">—</option>{meta?.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
      <Field label={t('clients.fields.phone')}><PhoneInput value={watch('phone') ?? ''} onChange={(v) => setValue('phone', v, { shouldDirty: true })} country={watch('country')} /></Field>
      <Field label={t('clients.fields.city')}><CityInput country={watch('country')} {...register('city')} /></Field>
      <Field label={t('clients.fields.address')} className="sm:col-span-2"><Textarea rows={2} {...register('address')} /></Field>
      {type === 'company' && <Field label={t('clients.fields.ice')} hint={t('clients.ice_hint')}><Input dir="ltr" {...register('ice')} /></Field>}
      <Field label={t('clients.fields.tax_id')}><Input dir="ltr" {...register('tax_id')} /></Field>
      {!compact && <Field label={t('clients.fields.notes')} className="sm:col-span-2"><Textarea rows={3} {...register('notes')} /></Field>}
    </form>
  );
  const footer = <><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={handleSubmit((v) => save.mutate(v))}>{t('common.save')}</Button></>;
  const title = client ? t('clients.edit') : t('clients.new');
  return compact ? <Modal open={open} onClose={onClose} title={title} footer={footer} size="lg">{fields}</Modal> : <Drawer open={open} onClose={onClose} title={title} footer={footer}>{fields}</Drawer>;
}
