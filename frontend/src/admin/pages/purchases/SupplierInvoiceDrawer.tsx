import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Download, Paperclip, Trash2, Wallet } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { ClientProject, Paginated, SupplierInvoice, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { fitForUpload, uploadWithProgress } from '../../core/upload';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, money } from '../../core/format';
import { todayIso, toNumber } from '../../core/utils';
import { Button, Drawer, ErrorState, Field, Input, Select, Skeleton, Textarea, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { PaymentDialog } from '../../components/PaymentDialog';
import { useSupplierOptions } from './Suppliers';

interface Form {
  supplier_id: string; client_project_id: string; supplier_number: string; subject: string; currency: string; issue_date: string; due_date: string;
  subtotal: string; tax_rate: string; tax_total: string; notes: string;
}
const CUSTOM = 'custom';
const vat = (subtotal: string, rate: string) => (Math.round(toNumber(subtotal) * toNumber(rate)) / 100).toFixed(2);

export function SupplierInvoiceDrawer({ id, supplierId, onClose, onCreated }: { id: number | null; supplierId?: string; onClose: () => void; onCreated: (id: number) => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const meta = useMeta().data;
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const file = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [payOpen, setPayOpen] = useState(false);

  const key = ['admin', 'supplier-invoices', 'detail', id];
  const q = useQuery({ queryKey: key, enabled: id !== null, queryFn: () => api.get<Wrapped<SupplierInvoice>>(`admin/supplier-invoices/${id}`).then((r) => r.data) });
  const inv = q.data;
  const suppliers = useSupplierOptions().data ?? [];
  const projects = useQuery({
    queryKey: ['admin', 'client-projects', 'options'], enabled: can('crm.view'), staleTime: 60_000,
    queryFn: () => api.get<Paginated<ClientProject>>('admin/client-projects', { per_page: 100 }).then((r) => r.data),
  }).data ?? [];
  const rates = meta?.tax_rates ?? [0, 7, 10, 14, 20];

  useEffect(() => {
    if (form || !meta) return;
    if (id === null) {
      setForm({ supplier_id: supplierId ?? '', client_project_id: '', supplier_number: '', subject: '', currency: meta.defaults.currency, issue_date: todayIso(), due_date: '', subtotal: '', tax_rate: String(meta.defaults.tax_rate), tax_total: '', notes: '' });
    } else if (inv) {
      const rate = meta.tax_rates.find((r) => Number(vat(inv.subtotal, String(r))) === Number(inv.tax_total));
      setForm({
        supplier_id: String(inv.supplier?.id ?? ''), client_project_id: String(inv.client_project?.id ?? ''), supplier_number: inv.supplier_number, subject: inv.subject ?? '',
        currency: inv.currency, issue_date: inv.issue_date, due_date: inv.due_date ?? '', subtotal: inv.subtotal, tax_rate: rate === undefined ? CUSTOM : String(rate), tax_total: inv.tax_total, notes: inv.notes ?? '',
      });
    }
  }, [form, id, inv, meta, supplierId]);

  const refresh = (data?: SupplierInvoice) => {
    if (data) qc.setQueryData(key, data);
    qc.invalidateQueries({ queryKey: ['admin', 'supplier-invoices'] });
    qc.invalidateQueries({ queryKey: ['admin', 'suppliers'] });
  };
  const fail = (e: unknown) => {
    if (e instanceof ApiError && e.status === 422 && Object.keys(e.errors).length) {
      setErrors(e.errors);
      toast(Object.values(e.errors)[0]?.[0] ?? t('validation.fix_errors'), 'error');
    } else toast((e as Error).message, 'error');
  };
  const save = useMutation({
    mutationFn: (v: Form) => {
      const body = {
        supplier_id: Number(v.supplier_id) || null, client_project_id: Number(v.client_project_id) || null, supplier_number: v.supplier_number, subject: v.subject || null,
        currency: v.currency, issue_date: v.issue_date, due_date: v.due_date || null, subtotal: toNumber(v.subtotal), tax_total: toNumber(v.tax_total), notes: v.notes || null,
      };
      return id === null ? api.post<Wrapped<SupplierInvoice>>('admin/supplier-invoices', body) : api.put<Wrapped<SupplierInvoice>>(`admin/supplier-invoices/${id}`, body);
    },
    onSuccess: (r) => {
      setErrors({});
      toast(t('common.saved'));
      if (id === null) { refresh(); onCreated(r.data.id); } else { refresh(r.data); setForm(null); }
    },
    onError: fail,
  });
  const act = useMutation({
    mutationFn: (fn: () => Promise<Wrapped<SupplierInvoice>>) => fn(),
    onSuccess: (r) => { refresh(r.data); toast(t('common.saved')); },
    onError: fail,
  });
  const upload = (f?: File) => {
    if (!f) return;
    act.mutate(async () => {
      const body = new FormData();
      body.append('file', await fitForUpload(f));
      return uploadWithProgress<Wrapped<SupplierInvoice>>(`admin/supplier-invoices/${id}/attachment`, body);
    });
  };

  const up = (patch: Partial<Form>) => setForm((x) => {
    if (!x) return x;
    const next = { ...x, ...patch };
    if (('subtotal' in patch || 'tax_rate' in patch) && next.tax_rate !== CUSTOM) next.tax_total = vat(next.subtotal, next.tax_rate);
    if ('tax_total' in patch) next.tax_rate = CUSTOM;
    return next;
  });
  const err = (k: string) => errors[k]?.[0];
  const manage = can('purchases.manage');
  const locked = !manage || inv?.status === 'cancelled';
  const options = inv?.supplier && !suppliers.some((s) => s.id === inv.supplier!.id) ? [inv.supplier, ...suppliers] : suppliers.filter((s) => s.is_active || String(s.id) === form?.supplier_id);

  return (
    <>
      <Drawer open onClose={onClose}
        title={id === null ? t('purchases.new') : <span className="inline-flex items-center gap-3"><bdi>{inv?.supplier_number ?? '…'}</bdi>{inv && <StatusBadge group="supplier_invoice_status" value={inv.status} />}</span>}
        footer={<>
          {inv && !locked && Number(inv.amount_paid) === 0 && (
            <Button variant="ghost" className="me-auto text-[#9b3d33]" icon={<Ban className="h-4 w-4" />}
              onClick={async () => { if (await confirm({ title: t('purchases.cancel_title'), message: t('purchases.cancel_text'), danger: true, confirmLabel: t('purchases.cancel') })) act.mutate(() => api.post(`admin/supplier-invoices/${id}/cancel`)); }}>{t('purchases.cancel')}</Button>
          )}
          <Button onClick={onClose}>{t('common.close')}</Button>
          {!locked && <Button variant="primary" loading={save.isPending} disabled={!form} onClick={() => form && save.mutate(form)}>{t('common.save')}</Button>}
        </>}>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !form ? <Skeleton className="h-72" /> : (
          <div className="space-y-6">
            <fieldset disabled={locked} className="grid gap-4 sm:grid-cols-2">
              <Field label={t('purchases.fields.supplier')} required error={err('supplier_id')}>
                <Select value={form.supplier_id} onChange={(e) => up({ supplier_id: e.target.value })} invalid={!!err('supplier_id')}>
                  <option value="">{t('purchases.choose_supplier')}</option>{options.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </Field>
              <Field label={t('purchases.fields.supplier_number')} required error={err('supplier_number')} hint={t('purchases.number_hint')}><Input dir="ltr" value={form.supplier_number} onChange={(e) => up({ supplier_number: e.target.value })} invalid={!!err('supplier_number')} /></Field>
              <Field label={t('documents.subject')} className="sm:col-span-2"><Input value={form.subject} onChange={(e) => up({ subject: e.target.value })} placeholder={t('purchases.subject_placeholder')} /></Field>
              <Field label={t('documents.project')} hint={t('purchases.project_hint')} className="sm:col-span-2">
                <Select value={form.client_project_id} onChange={(e) => up({ client_project_id: e.target.value })}>
                  <option value="">—</option>
                  {inv?.client_project && !projects.some((p) => p.id === inv.client_project!.id) && <option value={inv.client_project.id}>{inv.client_project.name}</option>}
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}{p.client ? ` — ${p.client.display_name}` : ''}</option>)}
                </Select>
              </Field>
              <Field label={t('documents.issue_date')} required error={err('issue_date')}><Input type="date" value={form.issue_date} onChange={(e) => up({ issue_date: e.target.value })} /></Field>
              <Field label={t('documents.due_date')} error={err('due_date')} hint={t('purchases.due_hint')}><Input type="date" value={form.due_date} onChange={(e) => up({ due_date: e.target.value })} /></Field>
              <Field label={t('documents.total_ht')} required error={err('subtotal')}><Input type="number" min={0} step="0.01" value={form.subtotal} onChange={(e) => up({ subtotal: e.target.value })} invalid={!!err('subtotal')} /></Field>
              <Field label={t('common.currency')}><Select value={form.currency} onChange={(e) => up({ currency: e.target.value })}>{(meta?.currencies ?? ['MAD', 'EUR']).map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label={t('documents.tax')}>
                <Select value={form.tax_rate} onChange={(e) => up({ tax_rate: e.target.value })}>{rates.map((r) => <option key={r} value={String(r)}>{r}%</option>)}<option value={CUSTOM}>{t('purchases.custom_vat')}</option></Select>
              </Field>
              <Field label={t('purchases.fields.tax_total')} error={err('tax_total')}><Input type="number" min={0} step="0.01" value={form.tax_total} onChange={(e) => up({ tax_total: e.target.value })} /></Field>
              <p className="flex items-center justify-between rounded-md bg-ivory/70 px-4 py-3 text-[14px] font-semibold sm:col-span-2 dark:bg-night/40">
                <span>{t('documents.total_ttc')}</span><output className="tabular-nums">{money(toNumber(form.subtotal) + toNumber(form.tax_total), form.currency, locale)}</output>
              </p>
              <Field label={t('documents.notes')} className="sm:col-span-2"><Textarea rows={2} value={form.notes} onChange={(e) => up({ notes: e.target.value })} /></Field>
            </fieldset>

            {id === null && <p className="text-[12.5px] text-taupe dark:text-ivory/55">{t('purchases.after_save_hint')}</p>}
            {inv && (
              <section className="border-t border-line pt-5 dark:border-night-3">
                <h3 className="mb-3 text-[14px] font-semibold">{t('purchases.attachment')}</h3>
                <div className="flex flex-wrap items-center gap-2">
                  {inv.attachment_name && <Button size="sm" icon={<Download className="h-3.5 w-3.5" />} onClick={() => api.download(`admin/supplier-invoices/${id}/attachment`, undefined, inv.attachment_name!).catch(fail)}><bdi className="max-w-[260px] truncate">{inv.attachment_name}</bdi></Button>}
                  {!locked && <Button size="sm" icon={<Paperclip className="h-3.5 w-3.5" />} loading={act.isPending} onClick={() => file.current?.click()}>{inv.attachment_name ? t('purchases.replace_file') : t('purchases.add_file')}</Button>}
                  {!inv.attachment_name && locked && <span className="text-[13px] text-taupe">—</span>}
                  <input ref={file} type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp" aria-label={t('purchases.add_file')} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
                </div>
              </section>
            )}
            {inv && inv.status !== 'cancelled' && (
              <section className="border-t border-line pt-5 dark:border-night-3">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-[14px] font-semibold">{t('purchases.payments')}</h3>
                  {manage && Number(inv.balance_due) > 0 && <Button size="sm" variant="primary" icon={<Wallet className="h-3.5 w-3.5" />} onClick={() => setPayOpen(true)}>{t('invoices.record_payment')}</Button>}
                </div>
                <p className="mb-2 text-[13px] text-taupe dark:text-ivory/60">{t('invoices.balance_hint', { amount: money(inv.balance_due, inv.currency, locale) })}</p>
                {!inv.payments?.length ? <p className="text-[13px] text-taupe">{t('invoices.no_payments')}</p> : (
                  <ul className="divide-y divide-line text-[13px] dark:divide-night-3">
                    {inv.payments.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0"><p className="font-medium tabular-nums">{money(p.amount, inv.currency, locale)}</p><p className="text-[12px] text-taupe">{date(p.paid_at, locale)} · {label('payment_method', p.method)}{p.reference && <> · <bdi>{p.reference}</bdi></>}</p></div>
                        {manage && (
                          <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t('invoices.delete_payment')}
                            onClick={async () => { if (await confirm({ title: t('invoices.delete_payment'), danger: true, confirmLabel: t('common.delete') })) act.mutate(() => api.del(`admin/supplier-payments/${p.id}`)); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        )}
      </Drawer>
      {inv && <PaymentDialog open={payOpen} onClose={() => setPayOpen(false)} url={`admin/supplier-invoices/${inv.id}/payments`} currency={inv.currency} balance={inv.balance_due} onSaved={() => { q.refetch(); refresh(); }} />}
    </>
  );
}
