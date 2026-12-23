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
    <div className="flex h-full flex-col glass p-6">
      {scope && <p className="mb-3 flex items-center gap-2 text-[13px] font-medium text-mist-dim">{scope}</p>}
      <p className="text-[15px] leading-snug text-mist-dim">{item.title}</p>
      <p className="mt-5 flex flex-wrap items-baseline gap-x-2 text-mist">
        <bdi className="text-4xl font-medium tracking-tight tabular-nums sm:text-[2.6rem]">{value}</bdi>
        {unit && <span className="text-[17px] font-medium text-mist-dim">{unit}</span>}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
        {d.change && (
          <span className="inline-flex items-center gap-1 rounded-full bg-glow/15 px-2.5 py-0.5 font-medium text-mist">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" /><bdi>{d.change}</bdi>
            {d.year && <span className="font-normal text-mist-dim">{t('investment.market.vs', { year: d.year - 1 })}</span>}
          </span>
        )}
        {d.year && <span className="text-mist-dim">{d.year}</span>}
      </div>
      {item.body && <p className="mt-4 text-[13px] leading-relaxed text-mist-dim">{item.body}</p>}
      {d.source && (
        <p className="mt-auto pt-5 text-[13px] text-mist-dim">
          {d.source_url
            ? <a href={d.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-mist">{d.source}<ArrowUpRight className="flip-rtl h-3 w-3" aria-hidden="true" /></a>
            : d.source}
        </p>
      )}
    </div>
  );
}
