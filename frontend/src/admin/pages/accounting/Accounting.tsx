import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { Download } from 'lucide-react';
import { api } from '@/lib/api';
import type { AccountingSummary } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { compactMoney, money, monthLabel } from '../../core/format';
import { todayIso, useUrlFilters } from '../../core/utils';
import { Button, Card, CardHeader, ErrorState, Field, Input, PageHeader, Select, Skeleton, useToast } from '../../components/ui';
import { Bars } from '../../components/LazyCharts';

const iso = (y: number, m: number, d: number) => { const x = new Date(y, m, d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
/** First and last day of a usual period, months counted from 0. */
function periodOf(key: string): [string, string] {
  const [y, m] = todayIso().split('-').map(Number);
  const quarter = Math.floor((m - 1) / 3) * 3;
  switch (key) {
    case 'last_month': return [iso(y, m - 2, 1), iso(y, m - 1, 0)];
    case 'quarter': return [iso(y, quarter, 1), iso(y, quarter + 3, 0)];
    case 'last_quarter': return [iso(y, quarter - 3, 1), iso(y, quarter, 0)];
    case 'year': return [iso(y, 0, 1), iso(y, 12, 0)];
    case 'last_year': return [iso(y - 1, 0, 1), iso(y - 1, 12, 0)];
    default: return [iso(y, m - 1, 1), iso(y, m, 0)];
  }
}
const PERIODS = ['month', 'last_month', 'quarter', 'last_quarter', 'year', 'last_year'] as const;

export default function Accounting() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const toast = useToast();
  const { values: f, set } = useUrlFilters(['from', 'to'] as const);
  const [start, end] = f.from && f.to ? [f.from, f.to] : periodOf('year');
  const preset = PERIODS.find((p) => periodOf(p).join() === `${start},${end}`) ?? 'custom';
  const [exporting, setExporting] = useState(false);
  const q = useQuery({ queryKey: ['admin', 'accounting', start, end], enabled: start <= end, placeholderData: keepPreviousData, queryFn: () => api.get<{ data: AccountingSummary }>('admin/accounting', { from: start, to: end }).then((r) => r.data) });
  const d = q.data;
  const m = (v: string) => money(v, d?.currency ?? 'MAD', locale);
  const download = () => { setExporting(true); api.download('admin/accounting/export', { from: start, to: end }, `journal-${start}-${end}.csv`).catch((e) => toast((e as Error).message, 'error')).finally(() => setExporting(false)); };
  const red = 'text-[#9b3d33] dark:text-[#e59a8f]';
  return (
    <div>
      <PageHeader title={t('nav.accounting')} subtitle={t('accounting.subtitle')} actions={<Button variant="primary" icon={<Download className="h-4 w-4" />} loading={exporting} onClick={download}>{t('accounting.export')}</Button>} />
      <Card className="mb-5 p-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(180px,240px)_auto_auto] sm:justify-start">
          <Field label={t('accounting.period')} className="col-span-2 sm:col-span-1"><Select value={preset} onChange={(e) => { if (e.target.value !== 'custom') { const [a, b] = periodOf(e.target.value); set({ from: a, to: b }); } }}>{PERIODS.map((p) => <option key={p} value={p}>{t(`accounting.periods.${p}`)}</option>)}{preset === 'custom' && <option value="custom">{t('accounting.periods.custom')}</option>}</Select></Field>
          <Field label={t('common.from')}><Input type="date" value={start} max={end} onChange={(e) => e.target.value && set({ from: e.target.value, to: e.target.value > end ? e.target.value : end })} /></Field>
          <Field label={t('common.to')}><Input type="date" value={end} min={start} onChange={(e) => e.target.value && set({ from: start, to: e.target.value })} /></Field>
        </div>
      </Card>
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !d ? <Skeleton className="h-96" /> : (
        <div className={clsx('space-y-5', q.isPlaceholderData && 'opacity-60')}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(['income', 'purchases', 'expenses', 'result'] as const).map((k) => (
              <Card key={k} className="p-4"><p className="text-[12px] text-taupe dark:text-ivory/55">{t(`accounting.${k}`)}</p><p className={clsx('mt-1 text-[16px] font-semibold tabular-nums sm:text-[20px]', k === 'result' && Number(d.result) < 0 && red)}>{m(d[k])}</p></Card>
            ))}
          </div>
          {d.other_currencies > 0 && <p className="rounded-md bg-[#fbf3e2] p-3 text-[13px] text-[#6b4a12] dark:bg-[#6b4a12]/30 dark:text-[#f0d9a8]" role="note">{t('accounting.other_currencies', { n: d.other_currencies, currency: d.currency })}</p>}
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader title={t('accounting.by_month')} subtitle={t('accounting.by_month_help')} />
              <Bars data={d.months.map((x) => ({ ...x, income: Number(x.income), costs: Number(x.costs) }))} xKey="month" height={280} xFormatter={(v) => monthLabel(v, locale)} valueFormatter={(v) => compactMoney(v, d.currency, locale)}
                series={[{ key: 'income', label: t('accounting.income') }, { key: 'costs', label: t('accounting.costs') }]} />
            </Card>
            <div className="space-y-5">
              <Card>
                <CardHeader title={t('accounting.cash')} />
                <Lines rows={[[t('accounting.cash_in'), m(d.cash_in)], [t('accounting.cash_out'), m(d.cash_out)]]} total={[t('accounting.cash_change'), m(String(Number(d.cash_in) - Number(d.cash_out)))]} />
              </Card>
              <Card>
                <CardHeader title={t('accounting.today')} subtitle={t('accounting.today_help')} />
                <Lines rows={[[<Link key="r" className="hover:underline" to="/admin/invoices">{t('accounting.receivable')}</Link>, m(d.receivable)], [<Link key="p" className="hover:underline" to="/admin/supplier-invoices?status=open">{t('accounting.payable')}</Link>, m(d.payable)], [<Link key="e" className="hover:underline" to="/admin/expenses?status=to_reimburse">{t('accounting.to_reimburse')}</Link>, m(d.to_reimburse)]]} />
              </Card>
            </div>
          </div>
          <Card>
            <CardHeader title={t('accounting.vat')} subtitle={t('accounting.vat_help')} />
            <div className="grid gap-6 md:grid-cols-2">
              {(['on_payments', 'on_invoices'] as const).map((k) => (
                <div key={k}><h3 className="mb-2 text-[13.5px] font-semibold">{t(`accounting.${k}`)}</h3>
                  <Lines rows={[[t('accounting.vat_collected'), m(d.vat[k].collected)], [t('accounting.vat_deductible'), m(d.vat[k].deductible)]]} total={[t(Number(d.vat[k].balance) < 0 ? 'accounting.vat_credit' : 'accounting.vat_due'), m(String(Math.abs(Number(d.vat[k].balance))))]} /></div>
              ))}
            </div>
          </Card>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader title={t('accounting.categories')} />
              {!d.categories.length ? <p className="text-[13px] text-taupe dark:text-ivory/55">{t('expenses.empty')}</p> : <Lines rows={d.categories.map((x) => [label('expense_category', x.category), m(x.amount)])} />}
            </Card>
            <Card>
              <CardHeader title={t('accounting.projects')} subtitle={t('accounting.projects_help')} />
              {!d.projects.length ? <p className="text-[13px] text-taupe dark:text-ivory/55">{t('accounting.no_project')}</p> : (
                <ul className="divide-y divide-line text-[13px] dark:divide-night-3">{d.projects.map((x) => <li key={x.id} className="flex items-start justify-between gap-4 py-2"><span className="min-w-0"><bdi className="block truncate">{x.name}</bdi><span className="text-[12px] text-taupe dark:text-ivory/55">{t('accounting.income')} <bdi>{m(x.income)}</bdi> · {t('accounting.costs')} <bdi>{m(x.costs)}</bdi></span></span><strong className={clsx('shrink-0 tabular-nums', Number(x.margin) < 0 && red)}>{m(x.margin)}</strong></li>)}</ul>
              )}
            </Card>
          </div>
          <p className="text-[12.5px] text-taupe dark:text-ivory/55">{t('accounting.disclaimer')}</p>
        </div>
      )}
    </div>
  );
}

function Lines({ rows, total }: { rows: Array<[React.ReactNode, string]>; total?: [string, string] }) {
  return (
    <dl className="space-y-2 text-[13.5px]">
      {rows.map(([k, v], i) => <div key={i} className="flex justify-between gap-4"><dt className="min-w-0 text-taupe dark:text-ivory/60">{k}</dt><dd className="shrink-0 tabular-nums"><bdi>{v}</bdi></dd></div>)}
      {total && <div className="flex justify-between gap-4 border-t border-line pt-2 font-semibold dark:border-night-3"><dt>{total[0]}</dt><dd className="shrink-0 tabular-nums"><bdi>{total[1]}</bdi></dd></div>}
    </dl>
  );
}
