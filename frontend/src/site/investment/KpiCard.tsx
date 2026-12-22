import { useTranslation } from 'react-i18next';
import { ArrowUpRight, TrendingUp } from 'lucide-react';
import type { CollectionItem, MarketIndicatorData } from '@/lib/types';
import { formatNumber } from '@/lib/locales';
import { useSite } from '../context';
import { unitLabel } from './marketData';

export function KpiCard({ item, scope }: { item: CollectionItem<MarketIndicatorData>; scope?: string }) {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const d = item.data;
  const value = typeof d.value === 'number' ? formatNumber(d.value, locale, { maximumFractionDigits: d.value < 10 ? 3 : 2 }) : d.value;
  const unit = unitLabel(d.unit, t);
  return (
    <div className="flex h-full flex-col border border-line bg-ivory p-6">
      {scope && <p className="mb-3 flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.2em] text-taupe"><span className="h-px w-5 bg-taupe/50" aria-hidden="true" />{scope}</p>}
      <p className="text-[13px] leading-snug text-charcoal-soft">{item.title}</p>
      <p className="mt-5 flex flex-wrap items-baseline gap-x-2 text-charcoal">
        <bdi className="text-4xl font-semibold tracking-tight tabular-nums sm:text-[2.6rem]">{value}</bdi>
        {unit && <span className="text-[15px] font-medium text-taupe">{unit}</span>}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
        {d.change && (
          <span className="inline-flex items-center gap-1 bg-sage/25 px-2 py-0.5 font-medium text-charcoal">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" /><bdi>{d.change}</bdi>
            {d.year && <span className="font-normal text-charcoal-soft">{t('investment.market.vs', { year: d.year - 1 })}</span>}
          </span>
        )}
        {d.year && <span className="text-taupe">{d.year}</span>}
      </div>
      {item.body && <p className="mt-4 text-[12px] leading-relaxed text-charcoal-soft">{item.body}</p>}
      {d.source && (
        <p className="mt-auto pt-5 text-[11px] text-taupe">
          {d.source_url
            ? <a href={d.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-charcoal">{d.source}<ArrowUpRight className="flip-rtl h-3 w-3" aria-hidden="true" /></a>
            : d.source}
        </p>
      )}
    </div>
  );
}
