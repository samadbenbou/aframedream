import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { formatDate } from '@/lib/locales';
import { usePost } from '../api';
import { usePath, useSite } from '../context';
import { useRegisterAlternates } from '../hooks';
import { Seo } from '../components/Seo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Img } from '../components/Img';
import { Prose } from '../components/Prose';
import { Reveal } from '../components/Reveal';
import { PostCard } from '../components/Cards';
import { SectionHeading } from '../components/SectionHeading';
import { ErrorState } from '../components/States';
import { ContactCtaSection } from '../sections/HomeSections';
import { Skeleton } from '@/components/ui/Skeleton';
import NotFoundPage from './NotFoundPage';

export default function PostPage() {
  const { slug } = useParams();
  const { t } = useTranslation('site');
  const { locale, site } = useSite();
  const path = usePath();
  const q = usePost(slug);
  const p = q.data;
  useRegisterAlternates(p?.alternates);

  if (q.isError && q.error instanceof ApiError && q.error.status === 404) return <NotFoundPage />;
  if (q.isError) return <div className="container-arch pb-24 pt-40"><ErrorState onRetry={() => q.refetch()} /></div>;
  if (!p) return <div className="container-arch mx-auto max-w-3xl space-y-6 pb-24 pt-40"><Skeleton className="h-12" /><Skeleton className="h-80" /></div>;

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.excerpt ?? undefined,
    datePublished: p.published_at ?? undefined, inLanguage: locale, image: p.cover_image ?? undefined,
    author: p.author ? { '@type': 'Person', name: p.author } : { '@type': 'Organization', name: site.company.name },
    publisher: { '@type': 'Organization', name: site.company.name },
  };

  return (
    <>
      <Seo title={p.seo?.title || p.title} description={p.seo?.description || p.excerpt} image={p.seo?.image || p.cover_image} type="article" jsonLd={jsonLd} />
      <article className="bg-ivory pb-24 pt-32 sm:pt-40">
        <header className="container-arch max-w-4xl">
          <Breadcrumbs items={[{ label: t('nav.blog'), to: path('blog') }, { label: p.title }]} />
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] uppercase tracking-[0.16em] text-taupe">
            {p.category && <Link to={`${path('blog')}?category=${encodeURIComponent(p.category.slug)}`} className="font-semibold text-charcoal hover:text-taupe">{p.category.name}</Link>}
            {p.published_at && <time dateTime={p.published_at}>{formatDate(p.published_at, locale, { dateStyle: 'long' })}</time>}
            <span>{t('common.minutesRead', { count: p.reading_minutes })}</span>
          </div>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">{p.title}</h1>
          {p.excerpt && <p className="mt-6 text-lg leading-relaxed text-charcoal-soft">{p.excerpt}</p>}
          {p.author && <p className="mt-6 text-[13px] text-taupe">{t('blog.by', { author: p.author })}</p>}
        </header>
        <Reveal className="container-arch mt-12 max-w-5xl">
          <Img src={p.cover_image} alt={p.title} variant="landscape" eager className="aspect-[16/9] w-full" />
        </Reveal>
        <div className="container-arch mt-14 max-w-3xl">
          <Prose source={p.body} size="lg" />
          <Link to={path('blog')} className="btn-outline mt-14"><ArrowLeft className="flip-rtl h-4 w-4" aria-hidden="true" />{t('cta.allArticles')}</Link>
        </div>
      </article>
      {p.related.length > 0 && (
        <section className="border-t border-line bg-ivory py-20 sm:py-28">
          <div className="container-arch">
            <SectionHeading eyebrow={t('nav.blog')} title={t('blog.related')} />
            <div className="grid gap-10 md:grid-cols-3">{p.related.slice(0, 3).map((r) => <PostCard key={r.id} post={r} />)}</div>
          </div>
        </section>
      )}
      <ContactCtaSection />
    </>
  );
}
