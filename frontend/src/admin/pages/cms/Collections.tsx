import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, ChevronRight, LineChart, ListChecks } from 'lucide-react';
import { api } from '@/lib/api';
import { useT } from '../../core/i18n';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/ui';

export interface CollectionGroup { group: string; label: string; data: string[]; count: number }
const MARKET = ['market_indicators', 'market_series'];

export default function Collections() {
  const { t } = useT();
  const q = useQuery({ queryKey: ['admin', 'collections'], queryFn: () => api.get<{ data: CollectionGroup[] }>('admin/collections').then((r) => r.data) });
  const groups = q.data ?? [];
  const market = groups.filter((g) => MARKET.includes(g.group));
  const others = groups.filter((g) => !MARKET.includes(g.group));

  const tile = (g: CollectionGroup) => (
    <Link key={g.group} to={`/admin/content/collections/${g.group}`}
      className="group flex items-center gap-4 rounded-lg border border-line bg-white p-4 transition-colors hover:border-taupe-light dark:border-night-3 dark:bg-night-2 dark:hover:border-sage/50">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sand-light text-taupe-dark dark:bg-night-3 dark:text-sage">
        {g.group === 'market_series' ? <LineChart className="h-5 w-5" /> : g.group === 'market_indicators' ? <BarChart3 className="h-5 w-5" /> : <ListChecks className="h-5 w-5" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold">{t(`collections.groups.${g.group}`, { defaultValue: g.label })}</p>
        <p className="truncate text-[12px] text-taupe dark:text-ivory/50">{t(`collections.help.${g.group}`, { defaultValue: g.label })}</p>
      </div>
      <Badge tone={g.count ? 'taupe' : 'neutral'}>{g.count}</Badge>
      <ChevronRight className="flip-rtl h-4 w-4 text-taupe" />
    </Link>
  );

  return (
    <div>
      <PageHeader title={t('nav.collections')} subtitle={t('collections.subtitle')} />
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[74px]" />)}</div>
      ) : !groups.length ? <Card><EmptyState title={t('cms.empty')} /></Card> : (
        <div className="space-y-8">
          {market.length > 0 && (
            <section>
              <h2 className="mb-1 text-[12px] font-semibold uppercase tracking-wider text-taupe dark:text-ivory/50">{t('collections.market_title')}</h2>
              <p className="mb-3 max-w-3xl text-[12.5px] text-taupe dark:text-ivory/55">{t('collections.market_help')}</p>
              <div className="grid gap-3 md:grid-cols-2">{market.map(tile)}</div>
            </section>
          )}
          <section>
            <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-taupe dark:text-ivory/50">{t('collections.editorial_title')}</h2>
            <div className="grid gap-3 md:grid-cols-2">{others.map(tile)}</div>
          </section>
        </div>
      )}
    </div>
  );
}
