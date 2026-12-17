import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { Download, Eye, FileText, FileUp, Link2, Mail, Percent, RefreshCw, Trash2, Upload, UserCheck, Users } from 'lucide-react';
import { api, request, ApiError } from '@/lib/api';
import { LOCALES, LOCALE_META, type Locale } from '@/lib/locales';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useAuth } from '../../core/auth';
import { useMeta } from '../../core/meta';
import { date, monthLabel, num } from '../../core/format';
import { formatBytes, useUrlFilters } from '../../core/utils';
import { uploadWithProgress } from '../../core/upload';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Field, Input, Modal, PageHeader, ProgressBar, Select, Skeleton, Table, Td, Th, Toggle, Tr, buttonClass, useConfirm, useToast } from '../../components/ui';
import { Bars, Donut, HBars } from '../../components/LazyCharts';

interface Guide {
  id: number; locale: Locale; title: string; version: string; original_name: string; size: number; is_active: boolean;
  download_count: number; links_issued: number; uploaded_by: { id: number; name: string } | null; created_at: string;
}
interface Stats {
  totals: { requests: number; leads: number; links_issued: number; downloads: number; unique_downloaders: number; conversion_rate: number; emailed: number };
  by_month: Array<{ month: string; requests: number; downloads: number }>;
  by_country: Array<{ country: string | null; name?: string | null; total: number }>;
  by_locale: Array<{ locale: string | null; total: number }>;
  by_budget: Array<{ budget_range: string | null; label: string | null; total: number }>;
  converted_to_client: number;
}

async function openPdf(id: number) {
  const w = window.open('', '_blank');
  try {
    const res = await request<Response>(`admin/investment-guides/${id}/file`, { raw: true });
    const url = URL.createObjectURL(await res.blob());
    if (w) w.location.href = url; else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    w?.close();
    throw e;
  }
}

export default function Guides() {
  const { t } = useT();
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const { locale } = useAdminLocale();
  const [upload, setUpload] = useState<{ locale?: Locale } | null>(null);
  const [replace, setReplace] = useState<Guide | null>(null);
  const canManage = can('guides.manage');
  const q = useQuery({ queryKey: ['admin', 'guides'], queryFn: () => api.get<{ data: Guide[] }>('admin/investment-guides').then((r) => r.data) });
  const guides = q.data ?? [];
  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: number; is_active?: boolean; title?: string }) => api.put(`admin/investment-guides/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'guides'] }); toast(t('common.saved')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.del(`admin/investment-guides/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'guides'] }); toast(t('common.deleted')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const preview = (id: number) => openPdf(id).catch((e) => toast((e as Error).message, 'error'));

  return (
    <div>
      <PageHeader title={t('guides.title')} subtitle={t('guides.subtitle')}
        actions={canManage && <Button variant="primary" icon={<Upload className="h-4 w-4" />} onClick={() => setUpload({})}>{t('guides.upload')}</Button>} />

      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {LOCALES.map((l) => {
              const active = guides.find((g) => g.locale === l && g.is_active);
              return (
                <Card key={l} className={clsx(!active && !q.isLoading && 'border-dashed')}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-taupe dark:text-ivory/50">{LOCALE_META[l].label}</p>
                      {q.isLoading ? <Skeleton className="mt-2 h-5 w-32" /> : active ? (
                        <>
                          <p className="mt-1.5 line-clamp-2 text-[14px] font-semibold">{active.title}</p>
                          <p className="mt-0.5 text-[12px] text-taupe dark:text-ivory/55">v{active.version} · {formatBytes(active.size)}</p>
                        </>
                      ) : <p className="mt-1.5 text-[13px] text-taupe dark:text-ivory/55">{t('guides.none_for_locale')}</p>}
                    </div>
                    {!q.isLoading && (active ? <Badge tone="success">{t('guides.active')}</Badge> : <Badge tone="warning">{t('guides.missing')}</Badge>)}
                  </div>
                  {!q.isLoading && (
                    <div className="mt-4 flex items-center justify-between gap-2">
                      {active ? <p className="text-[12px] text-taupe dark:text-ivory/55"><Download className="me-1 inline h-3.5 w-3.5" />{num(active.download_count, locale)} · <Link2 className="mx-1 inline h-3.5 w-3.5" />{num(active.links_issued, locale)}</p> : <span />}
                      {canManage && (active
                        ? <Button size="sm" variant="ghost" icon={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => setReplace(active)}>{t('guides.replace')}</Button>
                        : <Button size="sm" variant="secondary" icon={<Upload className="h-3.5 w-3.5" />} onClick={() => setUpload({ locale: l })}>{t('guides.upload')}</Button>)}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          <Card padded={false} className="mb-8">
            <div className="border-b border-line px-5 py-4 dark:border-night-3"><CardHeader className="mb-0" title={t('guides.files')} subtitle={t('guides.files_help')} /></div>
            {q.isLoading ? <div className="p-5"><Skeleton className="h-24" /></div> : !guides.length ? (
              <EmptyState icon={<FileText className="h-5 w-5" />} title={t('guides.empty')} description={t('guides.empty_text')}
                action={canManage && <Button variant="primary" onClick={() => setUpload({})}>{t('guides.upload')}</Button>} />
            ) : (
              <Table>
                <thead><tr><Th>{t('guides.file')}</Th><Th>{t('guides.language')}</Th><Th className="hidden md:table-cell">{t('guides.version')}</Th><Th className="hidden lg:table-cell">{t('guides.downloads')}</Th><Th className="hidden lg:table-cell">{t('guides.uploaded')}</Th><Th>{t('guides.active')}</Th><Th className="w-32" /></tr></thead>
                <tbody>
                  {guides.map((g) => (
                    <Tr key={g.id}>
                      <Td>
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-sand-light text-taupe-dark dark:bg-night-3 dark:text-sage"><FileText className="h-4 w-4" /></div>
                          <div className="min-w-0"><p className="truncate font-medium">{g.title}</p><p className="truncate text-[11.5px] text-taupe" dir="ltr">{g.original_name} · {formatBytes(g.size)}</p></div>
                        </div>
                      </Td>
                      <Td><Badge tone="taupe">{LOCALE_META[g.locale]?.short ?? g.locale}</Badge></Td>
                      <Td className="hidden md:table-cell"><span dir="ltr">v{g.version}</span></Td>
                      <Td className="hidden lg:table-cell">{num(g.download_count, locale)} <span className="text-[11.5px] text-taupe">/ {num(g.links_issued, locale)} {t('guides.links')}</span></Td>
                      <Td className="hidden text-[12.5px] lg:table-cell">{date(g.created_at, locale)}{g.uploaded_by && <span className="block text-[11.5px] text-taupe">{g.uploaded_by.name}</span>}</Td>
                      <Td><Toggle checked={g.is_active} disabled={!canManage || update.isPending} onChange={(v) => update.mutate({ id: g.id, is_active: v })} label={<span className="sr-only">{t('guides.active')}</span>} /></Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          <Button size="icon" variant="ghost" onClick={() => preview(g.id)} aria-label={t('guides.preview')} title={t('guides.preview')}><Eye className="h-4 w-4" /></Button>
                          {canManage && <Button size="icon" variant="ghost" onClick={() => setReplace(g)} aria-label={t('guides.replace')} title={t('guides.replace')}><RefreshCw className="h-4 w-4" /></Button>}
                          {canManage && <Button size="icon" variant="ghost" aria-label={t('common.delete')} title={t('common.delete')}
                            onClick={async () => { if (await confirm({ title: t('guides.delete_title'), message: t('guides.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(g.id); }}><Trash2 className="h-4 w-4" /></Button>}
                        </div>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </>
      )}

      <GuideStats />
      {upload && <UploadModal initialLocale={upload.locale} onClose={() => setUpload(null)} />}
      {replace && <ReplaceModal guide={replace} onClose={() => setReplace(null)} />}
    </div>
  );
}

function GuideStats() {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const meta = useMeta().data;
  const { values: f, set, clear } = useUrlFilters(['date_from', 'date_to', 'country', 'locale', 'budget_range'] as const);
  const q = useQuery({ queryKey: ['admin', 'guide-stats', f], queryFn: () => api.get<{ data: Stats }>('admin/investment-guides-stats', f).then((r) => r.data) });
  const s = q.data;
  const leadsLink = `/admin/leads?${new URLSearchParams(Object.entries({ source: 'investment_guide', ...f }).filter(([, v]) => v) as [string, string][]).toString()}`;
  const tiles = s ? [
    { icon: Users, label: t('guides.stats.requests'), value: num(s.totals.requests, locale) },
    { icon: Download, label: t('guides.stats.downloads'), value: num(s.totals.downloads, locale) },
    { icon: UserCheck, label: t('guides.stats.unique_downloaders'), value: num(s.totals.unique_downloaders, locale) },
    { icon: Mail, label: t('guides.stats.emailed'), value: num(s.totals.emailed, locale) },
    { icon: Percent, label: t('guides.stats.conversion_rate'), value: `${num(s.totals.conversion_rate, locale, { maximumFractionDigits: 1 })} %`, hint: t('guides.stats.converted', { count: s.converted_to_client }) },
  ] : [];
  const hasFilters = Object.values(f).some(Boolean);

  return (
    <section aria-labelledby="guide-stats">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="guide-stats" className="text-[17px] font-semibold">{t('guides.stats.title')}</h2>
          <p className="text-[12.5px] text-taupe dark:text-ivory/55">{t('guides.stats.subtitle')}</p>
        </div>
        <Link to={leadsLink} className={buttonClass('secondary', 'sm')}><Users className="h-3.5 w-3.5" />{t('guides.view_leads')}</Link>
      </div>
      <Card className="mb-4" padded={false}>
        <div className="grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-6">
          <Field label={t('common.from')}><Input type="date" value={f.date_from} onChange={(e) => set({ date_from: e.target.value })} /></Field>
          <Field label={t('common.to')}><Input type="date" value={f.date_to} onChange={(e) => set({ date_to: e.target.value })} /></Field>
          <Field label={t('leads.fields.country')}>
            <Select value={f.country} onChange={(e) => set({ country: e.target.value })}><option value="">{t('common.all')}</option>{meta?.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select>
          </Field>
          <Field label={t('leads.fields.locale')}>
            <Select value={f.locale} onChange={(e) => set({ locale: e.target.value })}><option value="">{t('common.all')}</option>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select>
          </Field>
          <Field label={t('leads.fields.budget_range')}>
            <Select value={f.budget_range} onChange={(e) => set({ budget_range: e.target.value })}><option value="">{t('common.all')}</option>{meta?.budget_options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>
          </Field>
          <div className="flex items-end">{hasFilters && <Button variant="ghost" size="sm" onClick={clear}>{t('common.clear_filters')}</Button>}</div>
        </div>
      </Card>
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !s ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {tiles.map(({ icon: Icon, label, value, hint }) => (
              <Card key={label}>
                <div className="flex items-center justify-between"><p className="text-[12px] text-taupe dark:text-ivory/55">{label}</p><Icon className="h-4 w-4 text-sage" /></div>
                <p className="mt-2 text-[24px] font-semibold tracking-tight">{value}</p>
                {hint && <p className="text-[11.5px] text-taupe dark:text-ivory/45">{hint}</p>}
              </Card>
            ))}
          </div>
          {s.totals.requests === 0 && !hasFilters ? (
            <Card><EmptyState icon={<FileUp className="h-5 w-5" />} title={t('guides.stats.empty')} description={t('guides.stats.empty_text')} /></Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="lg:col-span-2">
                <CardHeader title={t('guides.stats.by_month')} />
                <Bars data={s.by_month} xKey="month" xFormatter={(m) => monthLabel(m, locale)}
                  series={[{ key: 'requests', label: t('guides.stats.requests') }, { key: 'downloads', label: t('guides.stats.downloads') }]} />
              </Card>
              <Card>
                <CardHeader title={t('guides.stats.by_country')} />
                {s.by_country.length ? <HBars data={s.by_country.slice(0, 10).map((c) => ({ name: c.name ?? c.country ?? t('common.unknown'), value: c.total }))} /> : <Empty />}
              </Card>
              <Card>
                <CardHeader title={t('guides.stats.by_locale')} />
                {s.by_locale.length ? <Donut data={s.by_locale.map((l) => ({ name: l.locale ? LOCALE_META[l.locale as Locale]?.label ?? l.locale : t('common.unknown'), value: l.total }))} /> : <Empty />}
              </Card>
              <Card className="lg:col-span-2">
                <CardHeader title={t('guides.stats.by_budget')} />
                {s.by_budget.length ? <HBars data={s.by_budget.map((b) => ({ name: b.label ?? b.budget_range ?? t('common.unknown'), value: b.total }))} /> : <Empty />}
              </Card>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Empty() {
  const { t } = useT();
  return <p className="py-10 text-center text-[12.5px] text-taupe dark:text-ivory/50">{t('common.no_data')}</p>;
}

function PdfInput({ file, onFile }: { file: File | null; onFile: (f: File | null) => void }) {
  const { t } = useT();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) onFile(f); }}
      className="flex items-center gap-3 rounded-md border-2 border-dashed border-line p-4 dark:border-night-3">
      <FileText className="h-6 w-6 shrink-0 text-taupe" />
      <div className="min-w-0 flex-1">
        {file ? <><p className="truncate text-[13px] font-medium">{file.name}</p><p className="text-[11.5px] text-taupe">{formatBytes(file.size)}</p></> : <p className="text-[12.5px] text-taupe">{t('guides.pdf_hint')}</p>}
      </div>
      <Button size="sm" variant="secondary" onClick={() => ref.current?.click()}>{t('media.choose_files')}</Button>
      <input ref={ref} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
    </div>
  );
}

function UploadModal({ initialLocale, onClose }: { initialLocale?: Locale; onClose: () => void }) {
  const { t } = useT();
  const qc = useQueryClient();
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [loc, setLoc] = useState<Locale>(initialLocale ?? 'fr');
  const [title, setTitle] = useState('');
  const [version, setVersion] = useState('');
  const [active, setActive] = useState(true);
  const [pct, setPct] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const submit = async () => {
    if (!file) { setErrors({ file: [t('guides.file_required')] }); return; }
    if (file.size > 50 * 1024 * 1024) { setErrors({ file: [t('guides.file_too_large')] }); return; }
    const form = new FormData();
    form.append('file', file); form.append('locale', loc); form.append('title', title); form.append('is_active', active ? '1' : '0');
    if (version) form.append('version', version);
    setPct(0);
    try {
      await uploadWithProgress('admin/investment-guides', form, setPct);
      qc.invalidateQueries({ queryKey: ['admin', 'guides'] });
      toast(t('guides.uploaded_ok'));
      onClose();
    } catch (e) {
      setPct(null);
      if (e instanceof ApiError && e.status === 422) setErrors(e.errors);
      toast((e as Error).message, 'error');
    }
  };
  return (
    <Modal open onClose={onClose} title={t('guides.upload')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={pct !== null} onClick={submit}>{t('guides.upload')}</Button></>}>
      <div className="space-y-4">
        <Field label={t('guides.file')} required error={errors.file?.[0]}><PdfInput file={file} onFile={(f) => { setFile(f); if (f && !title) setTitle(f.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ')); }} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('guides.language')} required error={errors.locale?.[0]}>
            <Select value={loc} onChange={(e) => setLoc(e.target.value as Locale)}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select>
          </Field>
          <Field label={t('guides.version')} hint={t('guides.version_hint')} error={errors.version?.[0]}><Input dir="ltr" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="2026.12" /></Field>
        </div>
        <Field label={t('guides.guide_title')} required error={errors.title?.[0]}><Input dir={LOCALE_META[loc].dir} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Toggle checked={active} onChange={setActive} label={t('guides.activate_now')} />
        <p className="text-[12px] text-taupe dark:text-ivory/50">{t('guides.activate_help')}</p>
        {pct !== null && <ProgressBar value={pct} />}
      </div>
    </Modal>
  );
}

function ReplaceModal({ guide, onClose }: { guide: Guide; onClose: () => void }) {
  const { t } = useT();
  const qc = useQueryClient();
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [version, setVersion] = useState('');
  const [pct, setPct] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    if (!file) { setError(t('guides.file_required')); return; }
    const form = new FormData();
    form.append('file', file);
    if (version) form.append('version', version);
    setPct(0);
    try {
      await uploadWithProgress(`admin/investment-guides/${guide.id}/replace`, form, setPct);
      qc.invalidateQueries({ queryKey: ['admin', 'guides'] });
      toast(t('guides.replaced_ok'));
      onClose();
    } catch (e) {
      setPct(null);
      setError(e instanceof ApiError ? (e.field('file') ?? e.message) : (e as Error).message);
    }
  };
  return (
    <Modal open onClose={onClose} title={t('guides.replace_title', { title: guide.title })}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={pct !== null} onClick={submit}>{t('guides.replace')}</Button></>}>
      <div className="space-y-4">
        <p className="text-[13px] text-taupe dark:text-ivory/60">{t('guides.replace_help')}</p>
        <Field label={t('guides.file')} required error={error ?? undefined}><PdfInput file={file} onFile={setFile} /></Field>
        <Field label={t('guides.version')} hint={t('guides.current_version', { version: guide.version })}><Input dir="ltr" value={version} onChange={(e) => setVersion(e.target.value)} /></Field>
        {pct !== null && <ProgressBar value={pct} />}
      </div>
    </Modal>
  );
}
