import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, FileText } from 'lucide-react';
import type { GalleryItem } from '@/lib/types';
import { useService } from '../api';
import { isCabinService, usePath } from '../context';
import { useRegisterAlternates } from '../hooks';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { PhotoPanel } from '../components/PhotoPanel';
import { Reveal } from '../components/Reveal';
import { Prose } from '../components/Prose';
import { SectionHeading } from '../components/SectionHeading';
import { FaqAccordion } from '../components/FaqAccordion';
import { Gallery } from '../components/Gallery';
import { ContactActions } from '../components/ContactActions';
import { ProjectCard, ServiceCard, serviceVariant } from '../components/Cards';
import { ErrorState } from '../components/States';
import { CabinChooser } from '../sections/CabinChooser';
import { LeadForm } from '../forms/LeadForm';
import { Skeleton } from '@/components/ui/Skeleton';
import NotFoundPage from './NotFoundPage';
import { ApiError } from '@/lib/api';

export default function ServicePage() {
  const { slug } = useParams();
  const { t } = useTranslation('site');
  const path = usePath();
  const q = useService(slug);
  const s = q.data;
  useRegisterAlternates(s?.alternates);

  if (q.isError && q.error instanceof ApiError && q.error.status === 404) return <NotFoundPage />;
  if (q.isError) return <div className="container-arch pb-24 pt-40"><ErrorState onRetry={() => q.refetch()} /></div>;
  if (!s) return <div className="container-arch space-y-6 pb-24 pt-40"><Skeleton className="h-16 w-2/3" /><Skeleton className="h-80" /></div>;

  const gallery: GalleryItem[] = s.gallery.map((g, i) => ({ id: i + 1, type: 'image', url: g.url, video_url: null, caption: g.alt ?? null, alt: g.alt ?? s.title, category: null }));

  return (
    <>
      <Seo title={s.seo?.title || s.title} description={s.seo?.description || s.excerpt} image={s.seo?.image || s.hero_image} />
      <PageHero eyebrow={t('nav.services')} title={s.title} subtitle={s.subtitle || s.excerpt} image={s.hero_image} imageAlt={s.title} variant={serviceVariant(s)}
        crumbs={[{ label: t('nav.services'), to: path('services') }, { label: s.title }]}>
        {isCabinService(s)
          ? <a href="#cabin" className="btn-primary">{t('investment.ownCabin.link')}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></a>
          : <Link to={`${path('quote')}?service=${s.id}`} className="btn-primary">{t('cta.requestQuote')}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></Link>}
        <ContactActions whatsappMessage={t('whatsapp.serviceMessage', { service: s.title })} />
      </PageHero>

      {isCabinService(s) && <CabinChooser serviceId={s.id} />}

      <section className="py-14 sm:py-20">
        <div className="container-arch grid gap-14 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            {s.excerpt && s.subtitle && <p className="mb-8 text-xl font-medium leading-relaxed text-mist">{s.excerpt}</p>}
            <Prose source={s.body} size="lg" />
          </Reveal>
          {s.benefits.length > 0 && (
            <Reveal className="lg:col-span-4 lg:col-start-9" delay={0.08}>
              <div className="glass p-7 lg:sticky lg:top-28">
                <h2 className="h4">{t('services.benefits')}</h2>
                <ul className="mt-6 space-y-4">
                  {s.benefits.map((b, i) => (
                    <li key={i} className="flex gap-3 text-base leading-relaxed text-mist-dim">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-glow" aria-hidden="true" />{b}
                    </li>
                  ))}
                </ul>
                <Link to={`${path('quote')}?service=${s.id}`} className="btn-primary mt-8 w-full"><FileText className="h-4 w-4" aria-hidden="true" />{t('cta.requestQuote')}</Link>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {s.features.length > 0 && (
        <section className="py-14 sm:py-20">
          <div className="container-arch">
            <SectionHeading eyebrow={t('services.details')} title={t('services.detailsTitle', { service: s.title })} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {s.features.map((f, i) => (
                <Reveal key={i} delay={(i % 3) * 0.05} className="glass p-7">
                  <h3 className="h4">{f.title}</h3>
                  <p className="mt-3 text-base leading-relaxed text-mist-dim">{f.text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-14 sm:py-20">
        <div className="container-arch">
          <SectionHeading eyebrow={t('common.gallery')} title={t('services.galleryTitle')} />
          <Gallery items={gallery} showFilter={false} placeholderCount={3} />
        </div>
      </section>

      {s.related_projects.length > 0 && (
        <section className="py-14 sm:py-20">
          <div className="container-arch">
            <SectionHeading eyebrow={t('nav.projects')} title={t('common.relatedProjects')} />
            <div className="grid gap-10 md:grid-cols-3">{s.related_projects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
          </div>
        </section>
      )}

      {s.faqs.length > 0 && (
        <section className="py-14 sm:py-20">
          <div className="container-arch grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4"><SectionHeading eyebrow={t('common.faq')} title={t('services.faqTitle')} /></div>
            <div className="lg:col-span-8"><FaqAccordion items={s.faqs} /></div>
          </div>
        </section>
      )}

      <section className="py-14 sm:py-20" id="contact">
        <div className="container-arch grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow={t('cta.requestQuote')} title={t('services.formTitle', { service: s.title })} subtitle={t('services.formSubtitle')} />
            <ContactActions showEmail />
          </div>
          <PhotoPanel image={s.hero_image ?? undefined} className="p-5 sm:p-10 lg:col-span-7"><LeadForm variant="quote" defaultServiceId={s.id} /></PhotoPanel>
        </div>
      </section>

      {s.related_services.length > 0 && (
        <section className="py-14 sm:py-20">
          <div className="container-arch">
            <SectionHeading eyebrow={t('nav.services')} title={t('common.relatedServices')} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{s.related_services.slice(0, 3).map((r) => <ServiceCard key={r.id} service={r} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
