import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import {
  Banknote, BriefcaseBusiness, CheckCircle2, Clock, Download, FileCheck2, FileSpreadsheet, HardHat, Landmark, MessagesSquare, Receipt, UserPlus, Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import type { DashboardData, Wrapped } from '@/lib/types';
import { useAuth } from '../core/auth';
import { useT, useEnumLabel } from '../core/i18n';
import { useAdminLocale } from '../core/locale';
import { compactMoney, money, monthLabel, num, relativeTime } from '../core/format';
import { Card, CardHeader, EmptyState, ErrorState, PageHeader, Select, Skeleton } from '../components/ui';
import { StatusBadge } from '../components/StatusBadge';
import { MyDay } from './planning/MyDay';
import { AreaSeries, Bars, Donut, HBars } from '../components/LazyCharts';

function Kpi({ label, value, icon, to, hint, title, tone = 'default' }: { label: string; value: ReactNode; icon: ReactNode; to?: string; hint?: ReactNode; title?: string; tone?: 'default' | 'accent' }) {
  const body = (
    <div className={clsx('flex h-full flex-col rounded-lg border p-4 transition-colors',
      tone === 'accent' ? 'border-taupe bg-taupe text-ivory dark:border-sage/60 dark:bg-sage/15' : 'border-line bg-white hover:border-taupe/45 dark:border-night-3 dark:bg-night-2 dark:hover:border-sage/40')}>
      <div className="flex items-start gap-2.5">
        <span className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-md', tone === 'accent' ? 'bg-ivory/15 text-ivory dark:text-sage' : 'bg-sand-light text-taupe dark:bg-night-3 dark:text-sage')}>{icon}</span>
        <p className={clsx('min-w-0 pt-0.5 text-[11.5px] font-medium leading-tight', tone === 'accent' ? 'text-ivory/80' : 'text-taupe dark:text-ivory/55')}>{label}</p>
      </div>
      <p title={title} className={clsx('mt-2.5 break-words text-[clamp(17px,1.5vw,22px)] font-semibold tabular-nums leading-tight', tone === 'accent' ? 'text-ivory' : 'text-charcoal dark:text-ivory')}>{value}</p>
      {hint && <p className={clsx('mt-0.5 text-[11.5px] leading-snug', tone === 'accent' ? 'text-ivory/70' : 'text-taupe-light')}>{hint}</p>}
    </div>
  );
  return to ? <Link to={to} className="block h-full rounded-lg focus-visible:outline-2 focus-visible:outline-taupe">{body}</Link> : body;
}

function ChartCard({ title, subtitle, children, empty }: { title: string; subtitle?: string; children: ReactNode; empty?: boolean }) {
  const { t } = useT();
  return (
    <Card>
      <CardHeader title={title} subtitle={subtitle} />
      {empty ? <EmptyState className="py-10" title={t('dashboard.no_data')} description={t('dashboard.no_data_text')} /> : children}
    </Card>
  );
}

export default function Overview() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { user, can } = useAuth();
  const [months, setMonths] = useState(12);
  const q = useQuery({
    queryKey: ['admin', 'dashboard', months],
    queryFn: () => api.get<Wrapped<DashboardData>>('admin/dashboard', { months }).then((r) => r.data),
    refetchInterval: 120_000,
  });

  const header = (
    <PageHeader
      title={t('dashboard.greeting', { name: user?.name?.split(' ')[0] ?? '' })}
      subtitle={t('dashboard.subtitle')}
      actions={
        <Select className="w-auto" value={months} onChange={(e) => setMonths(Number(e.target.value))} aria-label={t('dashboard.period')}>
          {[6, 12, 24].map((m) => <option key={m} value={m}>{t('dashboard.last_n_months', { count: m })}</option>)}
        </Select>
      }
    />
  );

  if (q.isError) return <>{header}<ErrorState error={q.error} onRetry={() => q.refetch()} /></>;
  const d = q.data;
  const k = d?.kpis;
  const cur = d?.currency ?? 'MAD';
  const xf = (m: string) => monthLabel(m, locale);
  const sum = (arr: Array<Record<string, unknown>> | undefined, keys: string[]) => (arr ?? []).reduce((s, r) => s + keys.reduce((a, key) => a + Number(r[key] ?? 0), 0), 0);

  return (
    <div>
      {header}
      {!d ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-[92px]" />)}</div>
      ) : (
        <>
          <section aria-label={t('dashboard.kpis')} className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi tone="accent" label={t('dashboard.kpi.total_leads')} value={num(k!.total_leads, locale)} icon={<Users className="h-[18px] w-[18px]" />} to="/admin/leads" hint={t('dashboard.kpi.new_7d', { count: k!.new_leads_7d })} />
            <Kpi label={t('dashboard.kpi.new_leads')} value={num(k!.new_leads, locale)} icon={<UserPlus className="h-[18px] w-[18px]" />} to="/admin/leads?status=new" hint={t('dashboard.kpi.status_new')} />
            <Kpi label={t('dashboard.kpi.active_clients')} value={num(k!.active_clients, locale)} icon={<BriefcaseBusiness className="h-[18px] w-[18px]" />} to="/admin/clients" />
            <Kpi label={t('dashboard.kpi.investment_inquiries')} value={num(k!.investment_inquiries, locale)} icon={<Landmark className="h-[18px] w-[18px]" />} to="/admin/leads?type=investor" />
            <Kpi label={t('dashboard.kpi.guide_downloads')} value={num(k!.guide_downloads_30d, locale)} icon={<Download className="h-[18px] w-[18px]" />} to="/admin/investment/guides" hint={t('dashboard.kpi.total_n', { n: num(k!.guide_downloads_total, locale) })} />
            <Kpi label={t('dashboard.kpi.unread_conversations')} value={num(k!.unread_conversations, locale)} icon={<MessagesSquare className="h-[18px] w-[18px]" />} to="/admin/chat" />
            <Kpi label={t('dashboard.kpi.pending_quotations')} value={num(k!.pending_quotations, locale)} icon={<Clock className="h-[18px] w-[18px]" />} to="/admin/quotations?status=sent" />
            <Kpi label={t('dashboard.kpi.accepted_quotations')} value={num(k!.accepted_quotations, locale)} icon={<FileCheck2 className="h-[18px] w-[18px]" />} to="/admin/quotations?status=accepted" />
            <Kpi label={t('dashboard.kpi.invoices')} value={num(k!.invoices_total, locale)} icon={<Receipt className="h-[18px] w-[18px]" />} to="/admin/invoices" />
            <Kpi label={t('dashboard.kpi.paid_invoices')} value={num(k!.paid_invoices, locale)} icon={<CheckCircle2 className="h-[18px] w-[18px]" />} to="/admin/invoices?status=paid" hint={t('dashboard.kpi.revenue_year', { amount: compactMoney(Number(k!.revenue_paid_year), cur, locale) })} />
            <Kpi label={t('dashboard.kpi.outstanding')} value={compactMoney(Number(k!.outstanding_amount), cur, locale)} title={money(k!.outstanding_amount, cur, locale)} icon={<Banknote className="h-[18px] w-[18px]" />} to="/admin/invoices?status=issued" />
            <Kpi label={t('dashboard.kpi.active_projects')} value={num(k!.active_projects, locale)} icon={<HardHat className="h-[18px] w-[18px]" />} to="/admin/client-projects" />
          </section>

          {can('planning.use') && <MyDay />}

          <div className="mt-6 grid gap-5 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <ChartCard title={t('dashboard.charts.leads_over_time')} subtitle={t('dashboard.charts.leads_over_time_sub')} empty={sum(d.charts.leads_over_time, ['total']) === 0}>
                <Bars data={d.charts.leads_over_time} xKey="month" xFormatter={xf} stacked series={[{ key: 'client', label: t('enums.lead_type.client') }, { key: 'investor', label: t('enums.lead_type.investor') }]} />
              </ChartCard>
            </div>
            <ChartCard title={t('dashboard.charts.lead_sources')} empty={sum(d.charts.lead_sources, ['total']) === 0}>
              <Donut data={d.charts.lead_sources.map((s) => ({ name: label('lead_source', s.source), value: s.total }))} />
            </ChartCard>
            <ChartCard title={t('dashboard.charts.quotations_monthly')} subtitle={t('dashboard.charts.quotations_monthly_sub')} empty={sum(d.charts.quotations_monthly, ['count']) === 0}>
              <Bars data={d.charts.quotations_monthly} xKey="month" xFormatter={xf} series={[{ key: 'count', label: t('dashboard.charts.created') }, { key: 'accepted', label: t('dashboard.charts.accepted') }]} />
            </ChartCard>
            <div className="xl:col-span-2">
              <ChartCard title={t('dashboard.charts.invoice_revenue')} subtitle={t('dashboard.charts.invoice_revenue_sub', { currency: cur })} empty={sum(d.charts.invoice_revenue, ['invoiced', 'paid']) === 0}>
                <AreaSeries data={d.charts.invoice_revenue.map((r) => ({ ...r, invoiced: Number(r.invoiced), paid: Number(r.paid) }))} xKey="month" xFormatter={xf}
                  valueFormatter={(v) => compactMoney(v, cur, locale)} series={[{ key: 'invoiced', label: t('dashboard.charts.invoiced') }, { key: 'paid', label: t('dashboard.charts.paid') }]} />
              </ChartCard>
            </div>
            <ChartCard title={t('dashboard.charts.service_demand')} subtitle={t('dashboard.charts.service_demand_sub')} empty={sum(d.charts.service_demand, ['total']) === 0}>
              <HBars data={d.charts.service_demand.map((s) => ({ name: s.service || t('dashboard.charts.unspecified'), value: s.total }))} />
            </ChartCard>
            <div className="xl:col-span-2">
              <ChartCard title={t('dashboard.charts.investment_inquiries')} subtitle={t('dashboard.charts.investment_inquiries_sub')} empty={sum(d.charts.investment_inquiries, ['guide', 'contact']) === 0}>
                <Bars data={d.charts.investment_inquiries} xKey="month" xFormatter={xf} stacked series={[{ key: 'guide', label: t('dashboard.charts.guide_requests') }, { key: 'contact', label: t('dashboard.charts.investor_contacts') }]} />
              </ChartCard>
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <Card padded={false}>
              <div className="p-5 pb-2"><CardHeader className="mb-0" title={t('dashboard.recent_leads')} actions={<Link className="text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/60" to="/admin/leads">{t('common.view_all')}</Link>} /></div>
              {d.recent_leads.length === 0 ? <EmptyState title={t('leads.empty')} description={t('leads.empty_text')} /> : (
                <ul className="divide-y divide-line dark:divide-night-3">
                  {d.recent_leads.map((l) => (
                    <li key={l.id}>
                      <Link to={`/admin/leads/${l.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-ivory/70 dark:hover:bg-night-3/40">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-medium text-charcoal dark:text-ivory">{l.full_name}</p>
                          <p className="truncate text-[12px] text-taupe dark:text-ivory/55">{label('lead_source', l.source)} · {l.country ?? '—'} · {relativeTime(l.created_at, locale)}</p>
                        </div>
                        <StatusBadge group="lead_type" value={l.type} />
                        <StatusBadge group="lead_status" value={l.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            {can('chat.use') && (
              <Card padded={false}>
                <div className="p-5 pb-2"><CardHeader className="mb-0" title={t('dashboard.recent_conversations')} actions={<Link className="text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/60" to="/admin/chat">{t('common.view_all')}</Link>} /></div>
                {d.recent_conversations.length === 0 ? <EmptyState title={t('chat.empty')} description={t('chat.empty_text')} /> : (
                  <ul className="divide-y divide-line dark:divide-night-3">
                    {d.recent_conversations.map((c) => (
                      <li key={c.id}>
                        <Link to={`/admin/chat/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-ivory/70 dark:hover:bg-night-3/40">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-medium text-charcoal dark:text-ivory">{c.visitor_name || t('chat.visitor', { id: c.id })}</p>
                            <p className="truncate text-[12px] text-taupe dark:text-ivory/55">{c.latest_message?.body ?? '—'}</p>
                          </div>
                          <span className="text-[11.5px] text-taupe-light">{relativeTime(c.last_message_at, locale)}</span>
                          {c.unread_for_staff > 0 && <span className="min-w-5 rounded-full bg-[#9b3d33] px-1.5 text-center text-[10.5px] font-semibold leading-5 text-white">{c.unread_for_staff}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}
            {!can('chat.use') && (
              <Card>
                <CardHeader title={t('dashboard.shortcuts')} />
                <div className="grid gap-2 sm:grid-cols-2">
                  {can('quotes.manage') && <Link className="flex items-center gap-2 rounded-md border border-line p-3 text-[13px] hover:border-taupe dark:border-night-3" to="/admin/quotations/new"><FileSpreadsheet className="h-4 w-4 text-taupe" />{t('quotations.new')}</Link>}
                  {can('cms.manage') && <Link className="flex items-center gap-2 rounded-md border border-line p-3 text-[13px] hover:border-taupe dark:border-night-3" to="/admin/content/pages">{t('nav.pages')}</Link>}
                </div>
              </Card>
            )}
          </div>
          <p className="mt-6 text-[11.5px] text-taupe-light">{t('dashboard.data_note')}</p>
        </>
      )}
    </div>
  );
}
