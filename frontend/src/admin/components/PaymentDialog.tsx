import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { useT, useEnumLabel } from '../core/i18n';
import { useMeta } from '../core/meta';
import { todayIso, toNumber } from '../core/utils';
import { Button, Field, Input, Modal, Select, Textarea, useToast } from './ui';

/** Records a payment on a client invoice or on a supplier invoice (same fields, different endpoint). */
export function PaymentDialog({ open, onClose, url, currency, balance, onSaved }: { open: boolean; onClose: () => void; url: string; currency: string; balance: string; onSaved: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const meta = useMeta().data;
  const toast = useToast();
  const [form, setForm] = useState({ amount: '', method: 'bank_transfer', paid_at: todayIso(), reference: '', notes: '' });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  useEffect(() => { if (open) { setForm({ amount: balance, method: 'bank_transfer', paid_at: todayIso(), reference: '', notes: '' }); setErrors({}); } }, [open, balance]);
  const save = useMutation({
    mutationFn: () => api.post(url, { ...form, amount: toNumber(form.amount) }),
    onSuccess: () => { toast(t('invoices.payment_recorded')); onSaved(); onClose(); },
    onError: (e) => (e instanceof ApiError && e.status === 422 ? setErrors(e.errors) : toast((e as Error).message, 'error')),
  });
  return (
    <Modal open={open} onClose={onClose} title={t('invoices.record_payment')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`${t('invoices.amount')} (${currency})`} required error={errors.amount?.[0]} hint={t('invoices.balance_hint', { amount: balance })}>
          <Input type="number" min={0.01} step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </Field>
        <Field label={t('invoices.method')}><Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>{(meta?.payment_methods ?? ['bank_transfer', 'cash', 'cheque', 'card', 'other']).map((m) => <option key={m} value={m}>{label('payment_method', m)}</option>)}</Select></Field>
        <Field label={t('invoices.paid_on')} error={errors.paid_at?.[0]}><Input type="date" value={form.paid_at} onChange={(e) => setForm({ ...form, paid_at: e.target.value })} /></Field>
        <Field label={t('invoices.reference')}><Input dir="ltr" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field>
        <Field label={t('documents.notes')} className="sm:col-span-2"><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
