import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, LayoutTemplate } from 'lucide-react';
import { api } from '@/lib/api';
import { useT } from '../../core/i18n';
import { Card, EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/ui';

interface PageRow { page: string; sections: string[]; count: number }

export default function Pages() {
  const { t } = useT();
  const q = useQuery({ queryKey: ['admin', 'pages'], queryFn: () => api.get<{ data: PageRow[] }>('admin/pages').then((r) => r.data) });
  return (
    <div>
      <PageHeader title={t('nav.pages')} subtitle={t('cms.pages_subtitle')} />
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : !q.data?.length ? <Card><EmptyState icon={<LayoutTemplate className="h-5 w-5" />} title={t('cms.empty')} /></Card> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {q.data.map((p) => (
            <Link key={p.page} to={`/admin/content/pages/${p.page}`}
              className="group rounded-lg border border-line bg-white p-5 transition-colors hover:border-taupe-light dark:border-night-3 dark:bg-night-2 dark:hover:border-sage/50">
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-sand-light text-taupe-dark dark:bg-night-3 dark:text-sage"><LayoutTemplate className="h-5 w-5" /></div>
                <ChevronRight className="flip-rtl h-4 w-4 text-taupe transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </div>
              <h2 className="mt-4 text-[15px] font-semibold">{t(`pages.names.${p.page}`)}</h2>
              <p className="mt-1 text-[12.5px] text-taupe dark:text-ivory/55">{t('cms.sections_count', { count: p.sections.length })}</p>
              <p className="mt-2 line-clamp-1 text-[11.5px] text-taupe-light dark:text-ivory/40">{p.sections.map((s) => t(`pages.sections.${s}`, { defaultValue: s })).join(' · ')}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
