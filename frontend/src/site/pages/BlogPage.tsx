import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { useBlog, useBlogCategories, usePage } from '../api';
import { text } from '../utils';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { PostCard } from '../components/Cards';
import { Pagination } from '../components/Pagination';
import { EmptyState, ErrorState } from '../components/States';
import { Skeleton } from '@/components/ui/Skeleton';

export default function BlogPage() {
  const { t } = useTranslation('site');
  const [params, setParams] = useSearchParams();
  const category = params.get('category');
  const pageNo = Math.max(1, parseInt(params.get('page') ?? '1', 10) || 1);
  const cms = usePage('blog').data;
  const hero = cms?.sections?.hero?.content;
  // Categories without articles would only lead to an empty page.
  const cats = (useBlogCategories().data ?? []).filter((c) => c.count !== 0);
  const q = useBlog({ category, page: pageNo, per_page: 9 });
  const posts = q.data?.data ?? [];
  const meta = q.data?.meta;

  const update = (next: { category?: string | null; page?: number }) => {
    const p = new URLSearchParams(params);
    if ('category' in next) { if (next.category) p.set('category', next.category); else p.delete('category'); p.delete('page'); }
    if (next.page) { if (next.page > 1) p.set('page', String(next.page)); else p.delete('page'); }
    setParams(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <Seo title={cms?.seo?.title || text(hero, 'title', t('nav.blog'))} description={cms?.seo?.description || text(hero, 'subtitle', t('blog.subtitle'))} />
      <PageHero eyebrow={text(hero, 'eyebrow', t('nav.blog'))} title={text(hero, 'title', t('blog.title'))} subtitle={text(hero, 'subtitle', t('blog.subtitle'))} crumbs={[{ label: t('nav.blog') }]} compact />
      <section className="bg-ivory pb-24 pt-4 sm:pb-32">
        <div className="container-arch">
          {cats.length > 0 && (
            <nav aria-label={t('blog.categories')} className="mb-12 flex flex-wrap gap-2 border-b border-line pb-6">
              {[{ slug: null as string | null, name: t('common.all') }, ...cats.map((c) => ({ slug: c.slug as string | null, name: c.name }))].map((c) => (
                <button key={c.slug ?? 'all'} type="button" onClick={() => update({ category: c.slug })} aria-pressed={category === c.slug}
                  className={clsx('border px-4 py-2 text-[12px] font-medium transition-colors', category === c.slug ? 'border-charcoal bg-charcoal text-ivory' : 'border-line text-charcoal hover:border-charcoal')}>
                  {c.name}
                </button>
              ))}
            </nav>
          )}
          {q.isLoading ? (
            <div className="grid gap-10 md:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="aspect-[16/14]" />)}</div>
          ) : q.isError ? (
            <ErrorState onRetry={() => q.refetch()} />
          ) : posts.length === 0 ? (
            <EmptyState title={t('blog.emptyTitle')} body={t('blog.emptyBody')} variant="landscape" />
          ) : (
            <div className={clsx('grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3', q.isPlaceholderData && 'opacity-60')}>
              {posts.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 0.05}><PostCard post={p} /></Reveal>)}
            </div>
          )}
          {meta && meta.last_page > 1 && <div className="mt-16"><Pagination page={meta.current_page} last={meta.last_page} onChange={(p) => update({ page: p })} /></div>}
        </div>
      </section>
    </>
  );
}
