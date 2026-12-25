import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Camera, Download, Plus } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { Expense } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, money } from '../../core/format';
import { todayIso, toNumber } from '../../core/utils';
import { fitForUpload } from '../../core/upload';
import { Button, Card, CardHeader, Field, Input, Modal, Select, Textarea, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

/** What I paid for the company: send the receipt, then follow the refund. */
export function MyExpenses({ expenses, onChange }: { expenses: Expense[]; onChange: () => void }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const failed = (e: unknown) => toast((e as Error).message, 'error');
  const cancel = useMutation({ mutationFn: (id: number) => api.del(`admin/my-space/expenses/${id}`), onSettled: onChange, onError: failed });
  return (
    <Card>
      <CardHeader title={t('expenses.mine')} subtitle={t('expenses.mine_help')} actions={<Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setAdding(true)}>{t('expenses.ask')}</Button>} />
      {!expenses.length ? <p className="text-[13px] text-taupe dark:text-ivory/55">{t('expenses.empty')}</p> : (
        <ul className="divide-y divide-line dark:divide-night-3">
          {expenses.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="min-w-0 text-[13.5px]"><bdi className="font-medium">{x.label}</bdi> · <span className="tabular-nums">{money(x.total, x.currency, locale)}</span><span className="block text-[12px] text-taupe dark:text-ivory/55">{date(x.spent_on, locale)}{x.reimbursed_on && <> · {t('expenses.received_on', { date: date(x.reimbursed_on, locale) })}</>}</span>{x.decision_note && <span className="block text-[12.5px]" dir="auto">{x.decision_note}</span>}</span>
              <span className="flex items-center gap-1.5"><StatusBadge group="expense_status" value={x.status} />
                {x.receipt_name && <Button size="icon" variant="ghost" aria-label={t('expenses.receipt')} onClick={() => api.download(`admin/my-space/expenses/${x.id}/receipt`, undefined, x.receipt_name!).catch(failed)}><Download className="h-4 w-4" /></Button>}
                {x.status === 'pending' && <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(x.id)}>{t('common.cancel')}</Button>}</span>
            </li>
          ))}
        </ul>
      )}
      {adding && <Ask onClose={() => setAdding(false)} onSaved={() => { setAdding(false); onChange(); }} />}
    </Card>
  );
}

function Ask({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const meta = useMeta().data;
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [f, setF] = useState({ spent_on: todayIso(), category: 'fuel', label: '', total: '', method: 'cash', notes: '' });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const save = useMutation({
    mutationFn: async () => {
      const body = new FormData();
      Object.entries({ ...f, total: String(toNumber(f.total)) }).forEach(([k, v]) => v && body.append(k, v));
      body.append('file', await fitForUpload(file!));
      return api.post('admin/my-space/expenses', body);
    },
    onSuccess: () => { toast(t('common.saved')); onSaved(); },
    onError: (e) => { if (e instanceof ApiError) setErrors(e.errors); toast((e as Error).message, 'error'); },
  });
  return (
    <Modal open onClose={onClose} title={t('expenses.ask')} footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} disabled={!file || !f.label.trim() || !toNumber(f.total)} onClick={() => save.mutate()}>{t('hr.send_request')}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Button className="w-full" icon={<Camera className="h-4 w-4" />} onClick={() => input.current?.click()}>{file ? <bdi className="truncate">{file.name}</bdi> : t('expenses.photo')}</Button>
          {errors.file && <p className="mt-1 text-[12px] text-[#9b3d33]" role="alert">{errors.file[0]}</p>}
          <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp,application/pdf" aria-label={t('expenses.photo')} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        <Field label={t('expenses.fields.label')} required error={errors.label?.[0]} className="sm:col-span-2"><Input value={f.label} maxLength={190} dir="auto" placeholder={t('expenses.label_placeholder')} onChange={(e) => setF({ ...f, label: e.target.value })} /></Field>
        <Field label={`${t('expenses.amount_paid')} (MAD)`} required error={errors.total?.[0]}><Input type="number" inputMode="decimal" min={0} step="0.01" value={f.total} onChange={(e) => setF({ ...f, total: e.target.value })} /></Field>
        <Field label={t('expenses.fields.spent_on')} error={errors.spent_on?.[0]}><Input type="date" max={todayIso()} value={f.spent_on} onChange={(e) => setF({ ...f, spent_on: e.target.value })} /></Field>
        <Field label={t('expenses.fields.category')}><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{meta?.expense.categories.filter((c) => !['salaries', 'social', 'taxes', 'bank'].includes(c)).map((c) => <option key={c} value={c}>{label('expense_category', c)}</option>)}</Select></Field>
        <Field label={t('invoices.method')}><Select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{meta?.payment_methods.map((m) => <option key={m} value={m}>{label('payment_method', m)}</option>)}</Select></Field>
        <Field label={t('hr.reason')} className="sm:col-span-2"><Textarea rows={2} dir="auto" maxLength={2000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
