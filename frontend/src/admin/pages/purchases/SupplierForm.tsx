import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import type { Supplier, Wrapped } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useMeta } from '../../core/meta';
import { Button, CityInput, Checkbox, Drawer, Field, Input, PhoneInput, Select, Textarea, useToast } from '../../components/ui';

const schema = z.object({
  name: z.string().trim().min(1),
  contact_name: z.string(),
  category: z.string(),
  email: z.union([z.string().trim().email(), z.literal('')]),
  phone: z.string(),
  country: z.string(),
  city: z.string(),
  address: z.string(),
  ice: z.string(),
  tax_id: z.string(),
  bank_name: z.string(),
  bank_rib: z.string(),
  payment_terms_days: z.coerce.number().int().min(0).max(365),
  notes: z.string(),
  is_active: z.boolean(),
});
type In = z.input<typeof schema>;
type V = z.output<typeof schema>;

export function SupplierForm({ open, onClose, supplier, onSaved }: { open: boolean; onClose: () => void; supplier?: Supplier | null; onSaved?: (s: Supplier) => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const meta = useMeta().data;
  const toast = useToast();
  const qc = useQueryClient();
  const { register, handleSubmit, reset, setError, watch, setValue, formState } = useForm<In, unknown, V>({ resolver: zodResolver(schema) });
  useEffect(() => {
    if (open) reset({
      name: supplier?.name ?? '', contact_name: supplier?.contact_name ?? '', category: supplier?.category ?? 'materials', email: supplier?.email ?? '',
      phone: supplier?.phone ?? '', country: supplier ? supplier.country ?? '' : 'MA', city: supplier?.city ?? '', address: supplier?.address ?? '',
      ice: supplier?.ice ?? '', tax_id: supplier?.tax_id ?? '', bank_name: supplier?.bank_name ?? '', bank_rib: supplier?.bank_rib ?? '',
      payment_terms_days: supplier?.payment_terms_days ?? 30, notes: supplier?.notes ?? '', is_active: supplier?.is_active ?? true,
    });
  }, [open, supplier, reset]);
  const save = useMutation({
    mutationFn: (v: V) => (supplier ? api.put<Wrapped<Supplier>>(`admin/suppliers/${supplier.id}`, v) : api.post<Wrapped<Supplier>>('admin/suppliers', v)),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'suppliers'] });
      toast(supplier ? t('common.saved') : t('suppliers.created'));
      onSaved?.(res.data);
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) Object.entries(e.errors).forEach(([k, m]) => setError(k as keyof In, { type: 'server', message: m[0] }));
      else toast((e as Error).message, 'error');
    },
  });
  // Server messages arrive translated; client-side checks use our own wording.
  const err = (k: keyof In) => {
    const e = formState.errors[k];
    if (!e) return undefined;
    return e.type === 'server' ? e.message : k === 'email' ? t('validation.email') : k === 'payment_terms_days' ? t('suppliers.terms_error') : t('validation.required');
  };
  const submit = handleSubmit((v) => save.mutate(v));
  return (
    <Drawer open={open} onClose={onClose} title={supplier ? t('suppliers.edit') : t('suppliers.new')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={submit}>{t('common.save')}</Button></>}>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <Field label={t('suppliers.fields.name')} required error={err('name')}><Input {...register('name')} invalid={!!err('name')} /></Field>
        <Field label={t('suppliers.fields.category')}><Select {...register('category')}>{(meta?.supplier_categories ?? ['materials']).map((c) => <option key={c} value={c}>{label('supplier_category', c)}</option>)}</Select></Field>
        <Field label={t('suppliers.fields.contact_name')}><Input {...register('contact_name')} /></Field>
        <Field label={t('suppliers.fields.country')}><Select {...register('country')}><option value="">—</option>{meta?.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
        <Field label={t('suppliers.fields.phone')}><PhoneInput value={watch('phone') ?? ''} onChange={(v) => setValue('phone', v, { shouldDirty: true })} country={watch('country')} /></Field>
        <Field label={t('suppliers.fields.email')} error={err('email')}><Input type="email" dir="ltr" {...register('email')} /></Field>
        <Field label={t('suppliers.fields.city')}><CityInput country={watch('country')} {...register('city')} /></Field>
        <Field label={t('suppliers.fields.payment_terms_days')} hint={t('suppliers.terms_hint')} error={err('payment_terms_days')}><Input type="number" min={0} max={365} {...register('payment_terms_days')} /></Field>
        <Field label={t('suppliers.fields.address')} className="sm:col-span-2"><Textarea rows={2} {...register('address')} /></Field>
        <Field label={t('suppliers.fields.ice')} hint={t('clients.ice_hint')} error={err('ice')}><Input dir="ltr" {...register('ice')} /></Field>
        <Field label={t('suppliers.fields.tax_id')} error={err('tax_id')}><Input dir="ltr" {...register('tax_id')} /></Field>
        <Field label={t('suppliers.fields.bank_name')}><Input {...register('bank_name')} /></Field>
        <Field label={t('suppliers.fields.bank_rib')} error={err('bank_rib')}><Input dir="ltr" {...register('bank_rib')} /></Field>
        <Field label={t('suppliers.fields.notes')} className="sm:col-span-2"><Textarea rows={3} {...register('notes')} /></Field>
        <Checkbox className="sm:col-span-2" label={t('suppliers.active_hint')} checked={!!watch('is_active')} onChange={(v) => setValue('is_active', v)} />
      </form>
    </Drawer>
  );
}
