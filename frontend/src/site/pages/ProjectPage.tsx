import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { GalleryItem } from '@/lib/types';
import { ApiError } from '@/lib/api';
import { useProject } from '../api';
import { usePath } from '../context';
import { useRegisterAlternates } from '../hooks';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { Prose } from '../components/Prose';
import { SectionHeading } from '../components/SectionHeading';
import { Gallery } from '../components/Gallery';
import { ProjectCard } from '../components/Cards';
import { ErrorState } from '../components/States';
import { ContactCtaSection } from '../sections/HomeSections';
import { Skeleton } from '@/components/ui/Skeleton';
import NotFoundPage from './NotFoundPage';

export default function ProjectPage() {
  const { slug } = useParams();
  const { t } = useTranslation('site');
  const path = usePath();
  const q = useProject(slug);
  const p = q.data;
  useRegisterAlternates(p?.alternates);

  if (q.isError && q.error instanceof ApiError && q.error.status === 404) return <NotFoundPage />;
  if (q.isError) return <div className="container-arch pb-24 pt-40"><ErrorState onRetry={() => q.refetch()} /></div>;
  if (!p) return <div className="container-arch space-y-6 pb-24 pt-40"><Skeleton className="h-16 w-2/3" /><Skeleton className="h-80" /></div>;

  const gallery: GalleryItem[] = p.gallery.map((g, i) => ({ id: i + 1, type: 'image', url: g.url, video_url: null, caption: g.alt ?? null, alt: g.alt ?? p.title, category: null }));
  const facts = [
    ...(p.location ? [{ label: t('projects.location'), value: p.location }] : []),
    ...(p.year ? [{ label: t('projects.year'), value: String(p.year) }] : []),
    ...(p.service ? [{ label: t('projects.service'), value: p.service.title }] : []),
    ...p.facts,
  ];

  return (
    <>
      <Seo title={p.seo?.title || p.title} description={p.seo?.description || p.summary} image={p.seo?.image || p.cover_image} type="article" />
      <PageHero eyebrow={t('nav.projects')} title={p.title} subtitle={p.summary} image={p.cover_image} variant="cabin"
        crumbs={[{ label: t('nav.projects'), to: path('projects') }, { label: p.title }]} />
      <section className="bg-ivory py-20 sm:py-28">
        <div className="container-arch grid gap-14 lg:grid-cols-12">
          {facts.length > 0 && (
            <Reveal className="lg:col-span-4">
              <dl className="border-t border-line">
                {facts.map((f, i) => (
                  <div key={i} className="flex justify-between gap-6 border-b border-line py-4 text-[14px]">
                    <dt className="text-taupe">{f.label}</dt><dd className="text-end font-medium text-charcoal">{f.value}</dd>
                  </div>
                ))}
              </dl>
              {p.service && <Link to={path('services', p.service.slug)} className="btn-outline mt-8">{p.service.title}</Link>}
            </Reveal>
          )}
          <Reveal className="lg:col-span-7 lg:col-start-6" delay={0.06}><Prose source={p.body} size="lg" /></Reveal>
        </div>
      </section>
      <section className="border-t border-line bg-ivory py-20 sm:py-28">
        <div className="container-arch">
          <SectionHeading eyebrow={t('common.gallery')} title={t('projects.galleryTitle')} />
          <Gallery items={gallery} showFilter={false} placeholderCount={3} />
        </div>
      </section>
      {p.related.length > 0 && (
        <section className="border-t border-line bg-ivory py-20 sm:py-28">
          <div className="container-arch">
            <SectionHeading eyebrow={t('nav.projects')} title={t('common.relatedProjects')} />
            <div className="grid gap-10 md:grid-cols-3">{p.related.map((r) => <ProjectCard key={r.id} project={r} />)}</div>
          </div>
        </section>
      )}
      <ContactCtaSection />
    </>
  );
}
