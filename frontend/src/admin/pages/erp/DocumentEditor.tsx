import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import {
  ArrowLeft, Ban, CheckCircle2, Copy, Download, FileCheck2, Lock, Plus, Printer, Receipt, Save, Send, Trash2, UserPlus, Wallet, XCircle, ChevronDown, ChevronUp,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALES, LOCALE_META, type Locale } from '@/lib/locales';
import type { AssistantItem, ClientProject, Invoice, LineItem, Paginated, Quotation, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, money } from '../../core/format';
import { todayIso, toNumber } from '../../core/utils';
import {
  Badge, Button, Card, CardHeader, Dl, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, Textarea, useConfirm, useToast,
} from '../../components/ui';
import { RowActions } from '../../components/TranslatableFields';
import { PaymentDialog } from '../../components/PaymentDialog';
import { StatusBadge } from '../../components/StatusBadge';
import { DescribeLines } from './DescribeLines';
import { ClientForm } from '../crm/ClientForm';
import { useClientOptions } from '../crm/ClientProjects';

type Kind = 'quotation' | 'invoice';
type Doc = Quotation | Invoice;
interface FormState {
  client_id: string; lead_id: string; client_project_id: string; locale: Locale; currency: string; issue_date: string; end_date: string;
  subject: string; notes: string; terms: string; items: LineItem[]; coupon: Applied | null;
}
type Applied = { code: string; type: 'percent' | 'amount'; value: string };

const blankItem = (tax: number): LineItem => ({ description: '', details: '', quantity: 1, unit: 'u', unit_price: 0, discount_percent: 0, tax_rate: tax });

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Mirrors the server computation (HasLineItems::recalculateTotals) for a live preview. */
export function computeTotals(items: LineItem[], coupon: Applied | null = null) {
  let gross = 0, discount = 0;
  const lines = items.map((it) => {
    const g = Math.round(toNumber(it.quantity) * toNumber(it.unit_price) * 100) / 100;
    const d = Math.round(g * (toNumber(it.discount_percent) / 100) * 100) / 100;
    const net = g - d;
    gross += g; discount += d;
    return net;
  });
  const net = gross - discount;
  const value = toNumber(coupon?.value);
  const off = coupon ? round2(coupon.type === 'percent' ? (net * value) / 100 : Math.min(value, net)) : 0;
  // Each line carries its share of the coupon, so that VAT is right at each rate.
  let sum = 0, given = 0, tax = 0;
  lines.forEach((line, i) => {
    sum += line;
    const upTo = net > 0 ? round2((off * sum) / net) : 0;
    tax += round2((line - (upTo - given)) * (toNumber(items[i].tax_rate) / 100));
    given = upTo;
  });
  return { lines, subtotal: gross, discount, coupon: off, tax, total: net - off + tax };
}

export default function DocumentEditor({ kind }: { kind: Kind }) {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const isQ = kind === 'quotation';
  const base = isQ ? 'quotations' : 'invoices';
  const { t } = useT();
  const label = useEnumLabel();
  const { locale: uiLocale } = useAdminLocale();
  const { can } = useAuth();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const clients = useClientOptions();
  const [form, setForm] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [clientModal, setClientModal] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});

  const doc = useQuery({
    queryKey: ['admin', base, 'detail', id],
    enabled: !isNew,
    queryFn: () => api.get<Wrapped<Doc>>(`admin/${base}/${id}`).then((r) => r.data),
  });
  const d = doc.data;
  useBreadcrumbLabel(isNew ? t(`${base}.new`) : d?.number ?? (d ? t('invoices.draft') : null));

  const defaultTax = meta?.defaults.tax_rate ?? 20;
  useEffect(() => {
    if (form) return;
    if (isNew && meta) {
      const days = isQ ? meta.defaults.quote_validity_days : meta.defaults.payment_terms_days;
      setForm({
        client_id: params.get('client_id') ?? '', lead_id: params.get('lead_id') ?? '', client_project_id: params.get('client_project_id') ?? '',
        locale: 'fr', currency: meta.defaults.currency ?? 'MAD', issue_date: todayIso(), end_date: todayIso(days ?? 30),
        subject: '', notes: '', terms: '', items: [blankItem(defaultTax)], coupon: null,
      });
    } else if (d) {
      setForm({
        client_id: String(d.client?.id ?? ''), lead_id: String((d as Quotation).lead_id ?? ''), client_project_id: String(d.client_project?.id ?? ''),
        locale: d.locale, currency: d.currency, issue_date: d.issue_date?.slice(0, 10) ?? todayIso(),
        end_date: (isQ ? (d as Quotation).valid_until : (d as Invoice).due_date)?.slice(0, 10) ?? '',
        subject: d.subject ?? '', notes: d.notes ?? '', terms: d.terms ?? '',
        items: d.items.map((it) => ({ ...it, details: it.details ?? '' })), coupon: d.coupon,
      });
    }
  }, [isNew, meta, d, form, params, isQ, defaultTax]);

  /** Adds lines the assistant wrote, in place of the empty ones. */
  const addLines = (items: AssistantItem[]) => setForm((f) => f && {
    ...f, items: [...f.items.filter((i) => i.description.trim() || toNumber(i.unit_price)), ...items.map((i) => ({ ...blankItem(defaultTax), ...i, details: i.details ?? '' }))],
  });
  const location = useLocation();
  const draft = (location.state as { draft?: { subject: string | null; items: AssistantItem[] } } | null)?.draft;
  const ready = !!form;
  useEffect(() => {
    if (!isNew || !ready || !draft) return;
    addLines(draft.items);
    setForm((f) => f && { ...f, subject: f.subject || (draft.subject ?? '') });
    navigate(location.pathname + location.search, { replace: true, state: null }); // used once, not again after a reload
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, ready, draft]);

  // Default client language for new documents
  useEffect(() => {
    if (!isNew || !form?.client_id) return;
    const c = clients.data?.find((x) => String(x.id) === form.client_id);
    if (c?.locale && c.locale !== form.locale && !form.subject && form.items.every((i) => !i.description)) setForm((f) => (f ? { ...f, locale: c.locale } : f));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form?.client_id, clients.data]);

  const projects = useQuery({
    queryKey: ['admin', 'client-projects', 'by-client', form?.client_id],
    enabled: !!form?.client_id,
    queryFn: () => api.get<Paginated<ClientProject>>('admin/client-projects', { client_id: form!.client_id, per_page: 100 }).then((r) => r.data),
  });

  const status = d?.status;
  const canManage = can(isQ ? 'quotes.manage' : 'invoices.manage');
  const locked = !canManage || (!isNew && (isQ ? !['draft', 'sent'].includes(status ?? '') : status !== 'draft'));
  const totals = useMemo(() => computeTotals(form?.items ?? [], form?.coupon), [form?.items, form?.coupon]);
  const currency = form?.currency ?? 'MAD';

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin', base] });
    qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  const payload = () => {
    const f = form!;
    return {
      client_id: Number(f.client_id) || null, lead_id: Number(f.lead_id) || null, client_project_id: Number(f.client_project_id) || null,
      locale: f.locale, currency: f.currency, issue_date: f.issue_date, [isQ ? 'valid_until' : 'due_date']: f.end_date || null,
      subject: f.subject || null, notes: f.notes || null, terms: f.terms || null, coupon_code: f.coupon?.code ?? null,
      items: f.items.filter((i) => i.description.trim()).map((i) => ({
        description: i.description, details: i.details || null, quantity: toNumber(i.quantity), unit: i.unit, unit_price: toNumber(i.unit_price),
        discount_percent: toNumber(i.discount_percent), tax_rate: toNumber(i.tax_rate),
      })),
    };
  };

  const save = useMutation({
    mutationFn: () => (isNew ? api.post<Wrapped<Doc>>(`admin/${base}`, payload()) : api.put<Wrapped<Doc>>(`admin/${base}/${id}`, payload())),
    onSuccess: (res) => {
      invalidate();
      setErrors({});
      toast(t('common.saved'));
      if (isNew) navigate(`/admin/${base}/${res.data.id}`, { replace: true });
      else {
        qc.setQueryData(['admin', base, 'detail', id], res.data);
        setForm(null);
      }
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) {
        setErrors(e.errors);
        toast(t('validation.fix_errors'), 'error');
      } else toast((e as Error).message, 'error');
    },
  });

  const action = async (key: string, fn: () => Promise<unknown>, success: string, after?: (r: unknown) => void) => {
    setBusy(key);
    try {
      const r = await fn();
      invalidate();
      await doc.refetch();
      setForm(null);
      toast(success);
      after?.(r);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const setStatus = (s: string) => action(`status-${s}`, () => api.post(`admin/quotations/${id}/status`, { status: s }), t('documents.status_changed', { status: label('quotation_status', s) }));

  const downloadPdf = async () => {
    setBusy('pdf');
    try {
      await api.download(`admin/${base}/${id}/pdf`, { download: 1 }, `${d?.number ?? base}.pdf`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  if (!isNew && doc.isError) return <ErrorState error={doc.error} onRetry={() => doc.refetch()} />;
  if (!form) return <div className="space-y-4"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-96" /></div>;

  const up = (patch: Partial<FormState>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const setItem = (i: number, patch: Partial<LineItem>) => up({ items: form.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  const moveItem = (i: number, dir: number) => {
    const j = i + dir;
    if (j < 0 || j >= form.items.length) return;
    const items = form.items.slice();
    [items[i], items[j]] = [items[j], items[i]];
    up({ items });
  };
  const err = (k: string) => errors[k]?.[0];
  const units = meta?.units ?? ['u', 'm2', 'm3', 'ml', 'kg', 'h', 'day', 'lot', 'forfait'];
  const taxRates = meta?.tax_rates ?? [0, 7, 10, 14, 20];
  const inv = !isQ ? (d as Invoice | undefined) : undefined;
  const quo = isQ ? (d as Quotation | undefined) : undefined;
  const docDir = LOCALE_META[form.locale]?.dir ?? 'ltr';

  return (
    <div>
      <PageHeader
        back={<Link to={`/admin/${base}`} className="mb-2 inline-flex items-center gap-1 text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/55"><ArrowLeft className="flip-rtl h-3.5 w-3.5" />{t(`nav.${base}`)}</Link>}
        title={isNew ? t(`${base}.new`) : <span className="inline-flex flex-wrap items-center gap-3"><span className="font-mono">{d?.number ?? t('invoices.draft')}</span><StatusBadge group={isQ ? 'quotation_status' : 'invoice_status'} value={status} /></span>}
        subtitle={!isNew && d ? `${d.client?.display_name ?? ''} · ${t('documents.created_by', { name: d.created_by?.name ?? '—', date: date(d.created_at, uiLocale) })}` : t(`${base}.editor_hint`)}
        actions={
          <>
            {!isNew && <Button icon={<Download className="h-4 w-4" />} loading={busy === 'pdf'} onClick={downloadPdf}>PDF</Button>}
            {!isNew && <Button icon={<Printer className="h-4 w-4" />} onClick={() => window.open(`/api/v1/admin/${base}/${id}/print`, '_blank', 'noopener')}>{t('documents.print')}</Button>}
            {!isNew && canManage && (isQ ? ['draft', 'sent', 'accepted'] : ['issued', 'partially_paid', 'paid', 'overdue']).includes(status ?? '') && (
              <Button icon={<Send className="h-4 w-4" />} onClick={() => setSendOpen(true)}>{t('documents.send')}</Button>
            )}
            {!locked && <Button variant="primary" icon={<Save className="h-4 w-4" />} loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>}
          </>
        }
      />

      {!isNew && (
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-white p-3 dark:border-night-3 dark:bg-night-2">
          {locked && <Badge tone="neutral"><Lock className="h-3 w-3" />{t('documents.locked')}</Badge>}
          {isQ && canManage && (
            <>
              {status === 'draft' && <Button size="sm" icon={<Send className="h-3.5 w-3.5" />} loading={busy === 'status-sent'} onClick={() => setStatus('sent')}>{t('quotations.mark_sent')}</Button>}
              {['draft', 'sent'].includes(status ?? '') && <Button size="sm" icon={<CheckCircle2 className="h-3.5 w-3.5" />} loading={busy === 'status-accepted'} onClick={() => setStatus('accepted')}>{t('quotations.mark_accepted')}</Button>}
              {['draft', 'sent'].includes(status ?? '') && <Button size="sm" icon={<XCircle className="h-3.5 w-3.5" />} loading={busy === 'status-rejected'} onClick={() => setStatus('rejected')}>{t('quotations.mark_rejected')}</Button>}
              {status === 'sent' && <Button size="sm" loading={busy === 'status-expired'} onClick={() => setStatus('expired')}>{t('quotations.mark_expired')}</Button>}
              <Button size="sm" icon={<Copy className="h-3.5 w-3.5" />} loading={busy === 'dup'}
                onClick={() => action('dup', () => api.post<Wrapped<Quotation>>(`admin/quotations/${id}/duplicate`), t('quotations.duplicated'), (r) => navigate(`/admin/quotations/${(r as Wrapped<Quotation>).data.id}`))}>{t('quotations.duplicate')}</Button>
              {can('invoices.manage') && ['sent', 'accepted'].includes(status ?? '') && (
                <Button size="sm" variant="primary" icon={<Receipt className="h-3.5 w-3.5" />} loading={busy === 'convert'}
                  onClick={async () => { if (await confirm({ title: t('quotations.convert_title'), message: t('quotations.convert_text') })) action('convert', () => api.post<Wrapped<Invoice>>(`admin/quotations/${id}/convert`), t('quotations.converted'), (r) => navigate(`/admin/invoices/${(r as Wrapped<Invoice>).data.id}`)); }}>
                  {t('quotations.convert')}
                </Button>
              )}
              {quo?.invoice_id && <Link to={`/admin/invoices/${quo.invoice_id}`} className="text-[12.5px] text-taupe underline">{t('quotations.view_invoice')}</Link>}
            </>
          )}
          {!isQ && canManage && (
            <>
              {status === 'draft' && (
                <Button size="sm" variant="primary" icon={<FileCheck2 className="h-3.5 w-3.5" />} loading={busy === 'issue'}
                  onClick={async () => { if (await confirm({ title: t('invoices.issue_title'), message: t('invoices.issue_text') })) action('issue', () => api.post(`admin/invoices/${id}/issue`), t('invoices.issued')); }}>
                  {t('invoices.issue')}
                </Button>
              )}
              {['issued', 'partially_paid', 'overdue'].includes(status ?? '') && <Button size="sm" variant="primary" icon={<Wallet className="h-3.5 w-3.5" />} onClick={() => setPayOpen(true)}>{t('invoices.record_payment')}</Button>}
              {!['cancelled', 'paid'].includes(status ?? '') && (
                <Button size="sm" icon={<Ban className="h-3.5 w-3.5" />} loading={busy === 'cancel'}
                  onClick={async () => { if (await confirm({ title: t('invoices.cancel_title'), message: t('invoices.cancel_text'), danger: true, confirmLabel: t('invoices.cancel') })) action('cancel', () => api.post(`admin/invoices/${id}/cancel`), t('invoices.cancelled')); }}>
                  {t('invoices.cancel')}
                </Button>
              )}
              {inv?.quotation && <Link to={`/admin/quotations/${inv.quotation.id}`} className="text-[12.5px] text-taupe underline">{t('invoices.from_quotation', { number: inv.quotation.number })}</Link>}
            </>
          )}
          {canManage && status === 'draft' && (
            <Button size="sm" variant="ghost" className="ms-auto text-[#9b3d33]" icon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={async () => { if (await confirm({ title: t('documents.delete_title'), danger: true, confirmLabel: t('common.delete') })) action('del', () => api.del(`admin/${base}/${id}`), t('common.deleted'), () => navigate(`/admin/${base}`)); }}>
              {t('common.delete')}
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title={t('documents.header')} />
            <fieldset disabled={locked} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label={t('documents.client')} required error={err('client_id')} className="sm:col-span-2">
                <div className="flex gap-2">
                  <Select value={form.client_id} onChange={(e) => up({ client_id: e.target.value, client_project_id: '' })} invalid={!!err('client_id')}>
                    <option value="">{t('documents.choose_client')}</option>
                    {clients.data?.map((c) => <option key={c.id} value={c.id}>{c.display_name}{c.city ? ` — ${c.city}` : ''}</option>)}
                  </Select>
                  {!locked && can('crm.manage') && <Button icon={<UserPlus className="h-4 w-4" />} onClick={() => setClientModal(true)} aria-label={t('clients.new')}><span className="hidden sm:inline">{t('common.new')}</span></Button>}
                </div>
              </Field>
              <Field label={t('documents.project')}>
                <Select value={form.client_project_id} onChange={(e) => up({ client_project_id: e.target.value })} disabled={!form.client_id}>
                  <option value="">—</option>
                  {projects.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              </Field>
              <Field label={t('documents.language')} hint={t('documents.language_hint')}>
                <Select value={form.locale} onChange={(e) => up({ locale: e.target.value as Locale })}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select>
              </Field>
              <Field label={t('common.currency')}>
                <Select value={form.currency} onChange={(e) => up({ currency: e.target.value })}>{(meta?.currencies ?? ['MAD', 'EUR']).map((c) => <option key={c}>{c}</option>)}</Select>
              </Field>
              <Field label={t('documents.issue_date')} error={err('issue_date')}><Input type="date" value={form.issue_date} onChange={(e) => up({ issue_date: e.target.value })} /></Field>
              <Field label={isQ ? t('documents.valid_until') : t('documents.due_date')} error={err(isQ ? 'valid_until' : 'due_date')}><Input type="date" value={form.end_date} onChange={(e) => up({ end_date: e.target.value })} /></Field>
              <Field label={t('documents.subject')} className="sm:col-span-2" error={err('subject')}><Input dir={docDir} value={form.subject} onChange={(e) => up({ subject: e.target.value })} placeholder={t('documents.subject_placeholder')} /></Field>
            </fieldset>
          </Card>

          <Card padded={false}>
            <div className="flex items-center justify-between gap-3 p-5 pb-3">
              <h2 className="text-[14.5px] font-semibold">{t('documents.items')}</h2>
              {err('items') && <span className="text-[12px] text-[#9b3d33]">{err('items')}</span>}
            </div>
            <div className="hidden gap-2 border-y border-line bg-ivory/60 px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-taupe 2xl:grid 2xl:grid-cols-[minmax(0,1fr)_80px_84px_110px_70px_78px_120px_96px] dark:border-night-3 dark:bg-night/40 dark:text-ivory/55" aria-hidden>
              <span>{t('documents.description')}</span><span>{t('documents.qty')}</span><span>{t('documents.unit')}</span><span>{t('documents.unit_price')}</span><span>{t('documents.discount')}</span><span>{t('documents.tax')}</span><span className="text-end">{t('documents.line_total')}</span><span />
            </div>
            <ul className="divide-y divide-line border-t border-line 2xl:border-t-0 dark:divide-night-3 dark:border-night-3">
              {form.items.map((it, i) => (
                <li key={i} className="px-5 py-3">
                  <fieldset disabled={locked} className="grid grid-cols-2 gap-2 sm:grid-cols-6 2xl:grid-cols-[minmax(0,1fr)_80px_84px_110px_70px_78px_120px_96px] 2xl:items-start">
                    <div className="col-span-2 flex items-start gap-2 sm:col-span-6 2xl:col-span-1">
                    <div className="min-w-0 flex-1">
                      <Input dir={docDir} value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} placeholder={t('documents.description_placeholder')} aria-label={t('documents.description')} invalid={!!err(`items.${i}.description`)} />
                      {(expanded[i] || it.details) && <Textarea dir={docDir} rows={2} className="mt-2 text-[12.5px]" value={it.details ?? ''} onChange={(e) => setItem(i, { details: e.target.value })} placeholder={t('documents.details_placeholder')} aria-label={t('documents.details')} />}
                      {!locked && !it.details && (
                        <button type="button" className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-taupe hover:text-charcoal" onClick={() => setExpanded((x) => ({ ...x, [i]: !x[i] }))}>
                          {expanded[i] ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}{t('documents.details')}
                        </button>
                      )}
                    </div>
                    {!locked && (
                      <div className="shrink-0 2xl:hidden">
                        <RowActions onUp={() => moveItem(i, -1)} onDown={() => moveItem(i, 1)} onRemove={form.items.length > 1 ? () => up({ items: form.items.filter((_, j) => j !== i) }) : undefined} />
                      </div>
                    )}
                    </div>
                    <Field label={<span className="2xl:sr-only">{t('documents.qty')}</span>}><Input type="number" min={0} step="any" value={it.quantity} onChange={(e) => setItem(i, { quantity: e.target.value })} /></Field>
                    <Field label={<span className="2xl:sr-only">{t('documents.unit')}</span>}><Select value={it.unit} onChange={(e) => setItem(i, { unit: e.target.value })}>{units.map((u) => <option key={u} value={u}>{label('unit', u)}</option>)}</Select></Field>
                    <Field label={<span className="2xl:sr-only">{t('documents.unit_price')}</span>}><Input type="number" min={0} step="0.01" value={it.unit_price} onChange={(e) => setItem(i, { unit_price: e.target.value })} /></Field>
                    <Field label={<span className="2xl:sr-only">{t('documents.discount')}</span>}><Input type="number" min={0} max={100} step="0.5" value={it.discount_percent} onChange={(e) => setItem(i, { discount_percent: e.target.value })} /></Field>
                    <Field label={<span className="2xl:sr-only">{t('documents.tax')}</span>}><Select value={String(toNumber(it.tax_rate))} onChange={(e) => setItem(i, { tax_rate: e.target.value })}>{Array.from(new Set([...taxRates, toNumber(it.tax_rate)])).map((r) => <option key={r} value={String(r)}>{r}%</option>)}</Select></Field>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-end text-[12px] font-medium text-charcoal-soft 2xl:sr-only dark:text-ivory/70">{t('documents.line_total')}</span>
                      <output className="flex h-10 items-center justify-end text-[13px] font-medium tabular-nums">{money(totals.lines[i] ?? 0, currency, uiLocale)}</output>
                    </div>
                    {!locked && (
                      <div className="hidden justify-end 2xl:flex">
                        <RowActions onUp={() => moveItem(i, -1)} onDown={() => moveItem(i, 1)} onRemove={form.items.length > 1 ? () => up({ items: form.items.filter((_, j) => j !== i) }) : undefined} />
                      </div>
                    )}
                  </fieldset>
                </li>
              ))}
            </ul>
            {!locked && (
              <div className="flex flex-wrap items-start gap-2 border-t border-line p-4 dark:border-night-3">
                <Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => up({ items: [...form.items, blankItem(defaultTax)] })}>{t('documents.add_line')}</Button>
                {meta?.assistant && <DescribeLines locale={form.locale} onLines={addLines} />}
              </div>
            )}
          </Card>

          <Card>
            <fieldset disabled={locked} className="grid gap-4 lg:grid-cols-2">
              <Field label={t('documents.notes')} hint={t('documents.notes_hint')}><Textarea dir={docDir} rows={4} value={form.notes} onChange={(e) => up({ notes: e.target.value })} /></Field>
              <Field label={t('documents.terms')} hint={t('documents.terms_hint')}><Textarea dir={docDir} rows={4} value={form.terms} onChange={(e) => up({ terms: e.target.value })} /></Field>
            </fieldset>
          </Card>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardHeader title={t('documents.totals')} subtitle={t('documents.totals_note')} />
            <dl className="space-y-2.5 text-[13.5px]">
              <div className="flex justify-between"><dt className="text-taupe dark:text-ivory/60">{t('documents.subtotal')}</dt><dd className="tabular-nums">{money(totals.subtotal, currency, uiLocale)}</dd></div>
              {totals.discount > 0 && <div className="flex justify-between"><dt className="text-taupe dark:text-ivory/60">{t('documents.discount_total')}</dt><dd className="tabular-nums">− {money(totals.discount, currency, uiLocale)}</dd></div>}
              {(form.coupon || !locked) && <CouponLine coupon={form.coupon} off={totals.coupon} error={err('coupon_code')} locked={locked} currency={currency} clientId={form.client_id} date={form.issue_date} suggested={isNew ? params.get('coupon') : null} onChange={(coupon) => { setErrors((e) => ({ ...e, coupon_code: [] })); up({ coupon }); }} />}
              <div className="flex justify-between"><dt className="text-taupe dark:text-ivory/60">{t('documents.total_ht')}</dt><dd className="tabular-nums">{money(totals.subtotal - totals.discount - totals.coupon, currency, uiLocale)}</dd></div>
              <div className="flex justify-between"><dt className="text-taupe dark:text-ivory/60">{t('documents.tax_total')}</dt><dd className="tabular-nums">{money(totals.tax, currency, uiLocale)}</dd></div>
              <div className="flex justify-between border-t border-line pt-3 text-[16px] font-semibold dark:border-night-3"><dt>{t('documents.total_ttc')}</dt><dd className="tabular-nums">{money(totals.total, currency, uiLocale)}</dd></div>
              {inv && (
                <>
                  <div className="flex justify-between pt-1"><dt className="text-taupe dark:text-ivory/60">{t('invoices.amount_paid')}</dt><dd className="tabular-nums">{money(inv.amount_paid, currency, uiLocale)}</dd></div>
                  <div className={clsx('flex justify-between font-semibold', toNumber(inv.balance_due) > 0 ? 'text-[#8a352c] dark:text-[#eba79d]' : 'text-[#3f5b31] dark:text-[#c3d8b3]')}><dt>{t('documents.balance_due')}</dt><dd className="tabular-nums">{money(inv.balance_due, currency, uiLocale)}</dd></div>
                </>
              )}
            </dl>
            {d && d.tax_breakdown?.length > 1 && (
              <div className="mt-4 border-t border-line pt-3 text-[12px] text-taupe dark:border-night-3">
                <p className="mb-1 font-medium">{t('documents.tax_breakdown')}</p>
                {d.tax_breakdown.map((b) => <p key={b.rate} className="flex justify-between tabular-nums"><span>{b.rate}% · {money(b.base, currency, uiLocale)}</span><span>{money(b.tax, currency, uiLocale)}</span></p>)}
              </div>
            )}
          </Card>

          {inv && (
            <Card>
              <CardHeader title={t('invoices.payments')} actions={canManage && ['issued', 'partially_paid', 'overdue'].includes(inv.status) && <Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setPayOpen(true)}>{t('common.add')}</Button>} />
              {!inv.payments?.length ? <p className="text-[13px] text-taupe">{t('invoices.no_payments')}</p> : (
                <ul className="space-y-2.5">
                  {inv.payments.map((p) => (
                    <li key={p.id} className="flex items-start justify-between gap-2 rounded-md border border-line p-2.5 text-[12.5px] dark:border-night-3">
                      <div>
                        <p className="font-semibold tabular-nums">{money(p.amount, currency, uiLocale)}</p>
                        <p className="text-taupe dark:text-ivory/55">{label('payment_method', p.method)} · {date(p.paid_at, uiLocale)}</p>
                        {p.reference && <p className="text-taupe-light" dir="ltr">{p.reference}</p>}
                      </div>
                      {canManage && (
                        <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t('common.delete')}
                          onClick={async () => { if (await confirm({ title: t('invoices.delete_payment'), danger: true, confirmLabel: t('common.delete') })) action(`pay-${p.id}`, () => api.del(`admin/payments/${p.id}`), t('common.deleted')); }}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {d && (
            <Card>
              <CardHeader title={t('documents.info')} />
              <Dl items={[
                [t('documents.language'), LOCALE_META[d.locale]?.label],
                ...(quo ? [[t('documents.sent_at'), quo.sent_at ? date(quo.sent_at, uiLocale) : null] as [string, string | null], [t('documents.accepted_at'), quo.accepted_at ? date(quo.accepted_at, uiLocale) : null] as [string, string | null]] : []),
                ...(inv ? [[t('invoices.issued_at'), inv.issued_at ? date(inv.issued_at, uiLocale) : null] as [string, string | null], [t('invoices.paid_at'), inv.paid_at ? date(inv.paid_at, uiLocale) : null] as [string, string | null]] : []),
                [t('documents.client'), d.client ? <Link key="c" className="hover:underline" to={`/admin/clients/${d.client.id}`}>{d.client.display_name}</Link> : null],
              ]} />
            </Card>
          )}
        </aside>
      </div>

      <ClientForm compact open={clientModal} onClose={() => setClientModal(false)} onSaved={(c) => { clients.refetch(); up({ client_id: String(c.id), locale: c.locale }); }} />
      {d && <SendDialog open={sendOpen} onClose={() => setSendOpen(false)} base={base} id={d.id} email={d.client?.email ?? ''} onSent={() => { invalidate(); doc.refetch(); setForm(null); }} />}
      {inv && <PaymentDialog open={payOpen} onClose={() => setPayOpen(false)} url={`admin/invoices/${inv.id}/payments`} currency={inv.currency} balance={inv.balance_due} onSaved={() => { invalidate(); doc.refetch(); setForm(null); }} />}
    </div>
  );
}

/** Promo code of the document: checked with the server before it is taken into account. */
function CouponLine({ coupon, off, error, locked, currency, clientId, date: day, suggested, onChange }: {
  coupon: Applied | null; off: number; error?: string; locked: boolean; currency: string; clientId: string; date: string; suggested: string | null; onChange: (c: Applied | null) => void;
}) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const [code, setCode] = useState(suggested ?? '');
  const check = useMutation({ mutationFn: () => api.get<Wrapped<Applied>>('admin/coupons/check', { code: code.trim(), client_id: clientId || undefined, currency, date: day }), onSuccess: (r) => { onChange(r.data); setCode(''); } });
  const problem = error ?? (check.error as Error | null)?.message;
  if (coupon) return (
    <div>
      <div className="flex items-center justify-between gap-2"><dt className="flex min-w-0 items-center gap-1 text-taupe dark:text-ivory/60">{t('coupons.code')} <bdi className="truncate font-mono text-[12px]">{coupon.code}</bdi>{!locked && <button type="button" className="flex h-7 w-7 items-center justify-center" aria-label={t('coupons.remove')} onClick={() => onChange(null)}><XCircle className="h-3.5 w-3.5" /></button>}</dt><dd className="shrink-0 tabular-nums">− {money(off, currency, locale)}</dd></div>
      {problem && <p role="alert" className="text-[12px] text-[#9b3d33] dark:text-[#eba79d]">{problem}</p>}
    </div>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) check.mutate(); }}>
      <div className="flex gap-2"><Input value={code} maxLength={40} dir="ltr" className="uppercase" placeholder={t('coupons.code')} aria-label={t('coupons.code')} onChange={(e) => { setCode(e.target.value); check.reset(); }} /><Button type="submit" disabled={!code.trim()} loading={check.isPending}>{t('coupons.apply')}</Button></div>
      {problem && <p role="alert" className="mt-1.5 text-[12px] text-[#9b3d33] dark:text-[#eba79d]">{problem}</p>}
    </form>
  );
}

function SendDialog({ open, onClose, base, id, email, onSent }: { open: boolean; onClose: () => void; base: string; id: number; email: string; onSent: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const [to, setTo] = useState(email);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  useEffect(() => { if (open) { setTo(email); setMessage(''); setErrors({}); } }, [open, email]);
  const send = useMutation({
    mutationFn: () => api.post(`admin/${base}/${id}/send`, { email: to, message: message || undefined }),
    onSuccess: () => { toast(t('documents.sent_ok', { email: to })); onSent(); onClose(); },
    onError: (e) => (e instanceof ApiError && e.status === 422 ? setErrors(e.errors) : toast((e as Error).message, 'error')),
  });
  return (
    <Modal open={open} onClose={onClose} title={t('documents.send_title')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" icon={<Send className="h-4 w-4" />} loading={send.isPending} onClick={() => send.mutate()}>{t('documents.send')}</Button></>}>
      <div className="space-y-4">
        <Field label={t('documents.send_to')} error={errors.email?.[0]}><Input type="email" dir="ltr" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <Field label={t('documents.send_message')} hint={t('documents.send_message_hint')}><Textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
