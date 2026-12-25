import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Download, Paperclip, Trash2, Wallet, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { ClientProject, Expense, Paginated, TeamMember, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date } from '../../core/format';
import { todayIso, toNumber } from '../../core/utils';
import { fitForUpload } from '../../core/upload';
import { Button, Drawer, ErrorState, Field, Input, Modal, Select, Skeleton, Textarea, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

type Form = Record<'spent_on' | 'category' | 'label' | 'merchant' | 'currency' | 'total' | 'rate' | 'tax_total' | 'method' | 'team_member_id' | 'client_project_id' | 'notes', string>;
const CUSTOM = 'custom';
/** VAT already inside a price paid. */
const included = (total: string, rate: string) => ((toNumber(total) * Number(rate)) / (100 + Number(rate))).toFixed(2);

export function ExpenseDrawer({ id, onClose, onCreated }: { id: number | null; onClose: () => void; onCreated: (id: number) => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const manage = can('expenses.manage');
  const meta = useMeta().data;
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [paying, setPaying] = useState(false);
  const [refusing, setRefusing] = useState(false);
  const key = ['admin', 'expenses', 'detail', id];
  const q = useQuery({ queryKey: key, enabled: id !== null, queryFn: () => api.get<Wrapped<Expense>>(`admin/expenses/${id}`).then((r) => r.data) });
  const x = q.data;
  const members = useQuery({ queryKey: ['admin', 'team', 'options'], enabled: can('team.view'), queryFn: () => api.get<Paginated<TeamMember>>('admin/team-members', { per_page: 100 }).then((r) => r.data) }).data ?? [];
  const projects = useQuery({ queryKey: ['admin', 'client-projects', 'options'], enabled: can('crm.view'), staleTime: 60_000, queryFn: () => api.get<Paginated<ClientProject>>('admin/client-projects', { per_page: 100 }).then((r) => r.data) }).data ?? [];

  useEffect(() => {
    if (form || !meta || (id !== null && !x)) return;
    const rate = x ? meta.tax_rates.find((r) => Number(included(x.total, String(r))) === Number(x.tax_total)) : 0;
    setForm({
      spent_on: x?.spent_on ?? todayIso(), category: x?.category ?? meta.expense.categories[0], label: x?.label ?? '', merchant: x?.merchant ?? '', currency: x?.currency ?? meta.defaults.currency, total: x?.total ?? '',
      rate: rate === undefined ? CUSTOM : String(rate), tax_total: x?.tax_total ?? '0', method: x?.method ?? 'card', team_member_id: String(x?.member?.id ?? ''), client_project_id: String(x?.client_project?.id ?? ''), notes: x?.notes ?? '',
    });
  }, [form, id, meta, x]);

  const up = (patch: Partial<Form>) => setForm((v) => {
    if (!v) return v;
    const next = { ...v, ...patch };
    if (('total' in patch || 'rate' in patch) && next.rate !== CUSTOM) next.tax_total = included(next.total, next.rate);
    return next;
  });
  const refresh = (data?: Expense) => {
    if (data) qc.setQueryData(['admin', 'expenses', 'detail', data.id], data);
    qc.invalidateQueries({ queryKey: ['admin', 'expenses'] });
    qc.invalidateQueries({ queryKey: ['admin', 'accounting'] });
  };
  const fail = (e: unknown) => {
    if (e instanceof ApiError && e.status === 422) setErrors(e.errors);
    if (e instanceof ApiError && e.status === 409) refresh();
    toast((e as Error).message, 'error');
  };
  const send = async (expense: number, f: File) => { const body = new FormData(); body.append('file', await fitForUpload(f)); return api.post<Wrapped<Expense>>(`admin/expenses/${expense}/receipt`, body); };
  const body = (f: Form) => ({ ...f, rate: undefined, total: toNumber(f.total), tax_total: toNumber(f.tax_total), team_member_id: Number(f.team_member_id) || null, client_project_id: Number(f.client_project_id) || null, merchant: f.merchant || null, notes: f.notes || null });
  const save = useMutation({
    mutationFn: async (f: Form) => (id === null ? api.post<Wrapped<Expense>>('admin/expenses', body(f)) : api.put<Wrapped<Expense>>(`admin/expenses/${id}`, body(f))),
    onSuccess: async (r) => {
      setErrors({});
      let data = r.data;
      // The expense is saved even if its receipt is refused: say so, and let the person try again from it.
      if (file) try { data = (await send(data.id, file)).data; } catch (e) { fail(e); }
      setFile(null);
      refresh(data);
      toast(t('common.saved'));
      if (id === null) onCreated(data.id);
    },
    onError: fail,
  });
  const act = useMutation({ mutationFn: (fn: () => Promise<Wrapped<Expense>>) => fn(), onSuccess: (r) => { refresh(r.data); setForm(null); setPaying(false); setRefusing(false); toast(t('common.saved')); }, onError: fail });
  const remove = useMutation({ mutationFn: () => api.del(`admin/expenses/${id}`), onSuccess: () => { onClose(); refresh(); toast(t('common.deleted')); }, onError: fail });
  // Approving also keeps what was corrected in the form (category, VAT, project).
  const approve = () => act.mutate(async () => { await api.put(`admin/expenses/${id}`, body(form!)); return api.post(`admin/expenses/${id}/decide`, { status: 'approved' }); });
  const locked = !manage || x?.status === 'reimbursed' || x?.status === 'refused';
  const err = (k: string) => errors[k]?.[0];
  return (
    <>
      <Drawer open onClose={onClose} title={id === null ? t('expenses.new') : <span className="inline-flex items-center gap-3"><bdi className="font-mono text-[15px]">{x?.reference ?? '…'}</bdi>{x?.member && <StatusBadge group="expense_status" value={x.status} />}</span>}
        footer={<>
          {x && !locked && x.status !== 'pending' && <Button variant="ghost" className="me-auto text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} loading={remove.isPending} onClick={async () => { if (await confirm({ title: t('expenses.delete_title'), message: x.label, danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button>}
          {x?.status === 'pending' && manage ? <>
            <Button icon={<X className="h-4 w-4" />} disabled={act.isPending} onClick={() => setRefusing(true)}>{t('hr.refuse')}</Button>
            <Button variant="primary" icon={<Check className="h-4 w-4" />} loading={act.isPending} onClick={approve}>{t('hr.approve')}</Button>
          </> : <>
            <Button onClick={onClose}>{t('common.close')}</Button>
            {!locked && <Button variant="primary" loading={save.isPending} disabled={!form?.label.trim() || !toNumber(form.total)} onClick={() => save.mutate(form!)}>{t('common.save')}</Button>}
          </>}
        </>}>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !form ? <Skeleton className="h-72" /> : (
          <div className="space-y-5">
            {x?.member && x.status === 'approved' && manage && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-sand-light/60 p-3.5 text-[13.5px] dark:bg-night-3"><span>{t('expenses.owed_to', { name: x.member.full_name })}</span><Button size="sm" variant="primary" icon={<Wallet className="h-3.5 w-3.5" />} onClick={() => setPaying(true)}>{t('expenses.pay_back')}</Button></div>
            )}
            {x?.status === 'reimbursed' && <p className="text-[13.5px] text-taupe dark:text-ivory/60">{t('expenses.paid_back', { date: date(x.reimbursed_on, locale), method: label('payment_method', x.reimbursed_method ?? 'other') })}</p>}
            {x?.decision_note && <p className="rounded-md bg-ivory p-3 text-[13.5px] dark:bg-night" dir="auto">{x.decision_note}</p>}
            <section>
              <h3 className="mb-2 text-[13px] font-medium">{t('expenses.receipt')}</h3>
              <div className="flex flex-wrap items-center gap-2">
                {x?.receipt_name && <Button size="sm" icon={<Download className="h-3.5 w-3.5" />} onClick={() => api.download(`admin/expenses/${id}/receipt`, undefined, x.receipt_name!).catch(fail)}><bdi className="max-w-[240px] truncate">{x.receipt_name}</bdi></Button>}
                {!locked && <Button size="sm" icon={<Paperclip className="h-3.5 w-3.5" />} loading={act.isPending && !!id && !refusing && !paying} onClick={() => input.current?.click()}>{file ? <bdi className="max-w-[220px] truncate">{file.name}</bdi> : t(x?.receipt_name ? 'purchases.replace_file' : 'purchases.add_file')}</Button>}
                {locked && !x?.receipt_name && <span className="text-[13px] text-taupe">—</span>}
                <input ref={input} type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp" aria-label={t('purchases.add_file')} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (id === null) setFile(f); else send(id, f).then((r) => { refresh(r.data); toast(t('common.saved')); }, fail); }} />
              </div>
            </section>
            <fieldset disabled={locked} className="grid gap-4 sm:grid-cols-2">
              <Field label={t('expenses.fields.label')} required error={err('label')} className="sm:col-span-2"><Input value={form.label} maxLength={190} dir="auto" placeholder={t('expenses.label_placeholder')} onChange={(e) => up({ label: e.target.value })} /></Field>
              <Field label={t('expenses.fields.category')}><Select value={form.category} onChange={(e) => up({ category: e.target.value })}>{meta?.expense.categories.map((c) => <option key={c} value={c}>{label('expense_category', c)}</option>)}</Select></Field>
              <Field label={t('expenses.fields.spent_on')} required error={err('spent_on')}><Input type="date" max={todayIso()} value={form.spent_on} onChange={(e) => up({ spent_on: e.target.value })} /></Field>
              <Field label={t('documents.total_ttc')} required error={err('total')}><Input type="number" min={0} step="0.01" value={form.total} onChange={(e) => up({ total: e.target.value })} /></Field>
              <Field label={t('common.currency')}><Select value={form.currency} onChange={(e) => up({ currency: e.target.value })}>{(meta?.currencies ?? ['MAD', 'EUR']).map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label={t('expenses.fields.vat')} hint={t('expenses.vat_hint')}><Select value={form.rate} onChange={(e) => up({ rate: e.target.value })}>{meta?.tax_rates.map((r) => <option key={r} value={String(r)}>{r === 0 ? t('expenses.no_vat') : `${r}%`}</option>)}<option value={CUSTOM}>{t('purchases.custom_vat')}</option></Select></Field>
              <Field label={t('purchases.fields.tax_total')} error={err('tax_total')}><Input type="number" min={0} step="0.01" value={form.tax_total} onChange={(e) => up({ tax_total: e.target.value, rate: CUSTOM })} /></Field>
              <Field label={t('expenses.fields.paid_by')} hint={t('expenses.paid_by_hint')}>
                <Select value={form.team_member_id} disabled={x?.status === 'pending'} onChange={(e) => up({ team_member_id: e.target.value })}><option value="">{t('expenses.company')}</option>{x?.member && !members.some((m) => m.id === x.member!.id) && <option value={x.member.id}>{x.member.full_name}</option>}{members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</Select>
              </Field>
              <Field label={t('invoices.method')}><Select value={form.method} onChange={(e) => up({ method: e.target.value })}>{meta?.payment_methods.map((m) => <option key={m} value={m}>{label('payment_method', m)}</option>)}</Select></Field>
              <Field label={t('expenses.fields.merchant')}><Input value={form.merchant} maxLength={190} dir="auto" onChange={(e) => up({ merchant: e.target.value })} /></Field>
              <Field label={t('documents.project')}><Select value={form.client_project_id} onChange={(e) => up({ client_project_id: e.target.value })}><option value="">—</option>{x?.client_project && !projects.some((p) => p.id === x.client_project!.id) && <option value={x.client_project.id}>{x.client_project.name}</option>}{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
              <Field label={t('documents.notes')} className="sm:col-span-2"><Textarea rows={2} dir="auto" value={form.notes} onChange={(e) => up({ notes: e.target.value })} /></Field>
            </fieldset>
          </div>
        )}
      </Drawer>
      {paying && x && <PayBack expense={x} busy={act.isPending} onClose={() => setPaying(false)} onPay={(v) => act.mutate(() => api.post(`admin/expenses/${id}/reimburse`, v))} />}
      {refusing && <Refuse busy={act.isPending} onClose={() => setRefusing(false)} onRefuse={(note) => act.mutate(() => api.post(`admin/expenses/${id}/decide`, { status: 'refused', note: note || null }))} />}
    </>
  );
}

function PayBack({ expense, busy, onClose, onPay }: { expense: Expense; busy: boolean; onClose: () => void; onPay: (v: { paid_at: string; method: string }) => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const meta = useMeta().data;
  const [v, setV] = useState({ paid_at: todayIso(), method: 'bank_transfer' });
  return (
    <Modal open onClose={onClose} title={t('expenses.owed_to', { name: expense.member?.full_name })} footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={busy} onClick={() => onPay(v)}>{t('expenses.pay_back')}</Button></>}>
      <p className="mb-4 text-[13.5px] text-taupe dark:text-ivory/60">{t('expenses.pay_back_help')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('invoices.paid_on')}><Input type="date" min={expense.spent_on} max={todayIso()} value={v.paid_at} onChange={(e) => setV({ ...v, paid_at: e.target.value })} /></Field>
        <Field label={t('invoices.method')}><Select value={v.method} onChange={(e) => setV({ ...v, method: e.target.value })}>{meta?.payment_methods.map((m) => <option key={m} value={m}>{label('payment_method', m)}</option>)}</Select></Field>
      </div>
    </Modal>
  );
}

function Refuse({ busy, onClose, onRefuse }: { busy: boolean; onClose: () => void; onRefuse: (note: string) => void }) {
  const { t } = useT();
  const [note, setNote] = useState('');
  return (
    <Modal open onClose={onClose} title={t('expenses.refuse_title')} footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={busy} onClick={() => onRefuse(note)}>{t('hr.refuse')}</Button></>}>
      <Field label={t('hr.note')}><Textarea rows={3} dir="auto" maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    </Modal>
  );
}
