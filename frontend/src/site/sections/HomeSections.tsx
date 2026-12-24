import { Link } from 'react-router';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ArrowUpRight, Download, MapPin } from 'lucide-react';
import type { CollectionItem, Section } from '@/lib/types';
import { useCabinPath, usePath, useSite } from '../context';
import { imageUrl, text } from '../utils';
import { Reveal } from '../components/Reveal';
import { CmsLink } from '../components/CmsLink';
import { SectionHeading } from '../components/SectionHeading';
import { Prose } from '../components/Prose';
import { Img } from '../components/Img';
import { PhotoPanel } from '../components/PhotoPanel';
import { ServiceIcon } from '../components/ServiceIcon';
import { FeaturedProject, PostCard, ProjectCard, ServiceCard } from '../components/Cards';
import { FaqAccordion } from '../components/FaqAccordion';
import { Gallery } from '../components/Gallery';
import { EmptyState, ErrorState } from '../components/States';
import { Skeleton } from '@/components/ui/Skeleton';
import { useBlog, useFaqs, useGallery, useProjects } from '../api';

type P = { section?: Section };

export function IntroSection({ section }: P) {
  const { t } = useTranslation('site');
  const c = section?.content;
  return (
    <section className="py-16 sm:py-24">
      <Reveal className="container-arch">
        <p className="eyebrow mb-5">{text(c, 'eyebrow', t('home.intro.eyebrow'))}</p>
        <h2 className="h1 max-w-5xl">{text(c, 'title', t('home.intro.title'))}</h2>
        {text(c, 'body') && <Prose source={text(c, 'body')} size="lg" className="mt-8 max-w-3xl" />}
      </Reveal>
    </section>
  );
}

/** The two offers: a cabin on the visitor's own land, or a share in the company's rental cabins. */
export function PathsSection({ section }: P) {
  const { t } = useTranslation('site');
  const path = usePath();
  const cabin = useCabinPath();
  const c = section?.content;
  const own = c?.items?.length ? c.items : t('home.paths.items', { returnObjects: true }) as Array<{ title: string; text: string }>;
  const cards = [
    { to: `${cabin}#cabin`, image: '/media/site/aframe-house-golden-hour.webp', label: text(c, 'cta_primary', t('home.paths.cta_primary')), button: 'btn-primary' },
    { to: path('investment'), image: '/media/site/aframe-cabins-waterside-dusk.webp', label: text(c, 'cta_secondary', t('home.paths.cta_secondary')), button: 'btn-light' },
  ];
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('home.paths.eyebrow'))} title={text(c, 'title', t('home.paths.title'))} />
        <div className="grid gap-5 lg:grid-cols-2">
          {cards.map((card, i) => (
            <Reveal key={card.to} delay={i * 0.06} className="relative isolate flex min-h-[26rem] items-end overflow-hidden rounded-[2rem] border border-white/15 p-6 sm:min-h-[32rem] sm:p-9">
              <img src={card.image} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover" />
              <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/70 to-ink/10" aria-hidden="true" />
              <div className="max-w-lg">
                <h3>{own[i]?.title}</h3>
                <p className="mt-4 text-[17px] leading-relaxed text-mist">{own[i]?.text}</p>
                <Link to={card.to} className={clsx(card.button, 'mt-7')}>{card.label}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></Link>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutSection({ section }: P) {
  const { t } = useTranslation('site');
  const c = section?.content;
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch grid items-center gap-12 lg:grid-cols-12 lg:gap-20">
        <Reveal className="lg:col-span-6">
          <Img src={section?.data?.image} alt={text(c, 'title', t('home.about.title'))} variant="interior" className="aspect-[4/5] w-full sm:aspect-[5/4] lg:aspect-[4/5] rounded-3xl" />
        </Reveal>
        <div className="lg:col-span-6">
          <SectionHeading eyebrow={text(c, 'eyebrow', t('home.about.eyebrow'))} title={text(c, 'title', t('home.about.title'))} className="!mb-8" />
          <Reveal delay={0.1}>
            <Prose source={text(c, 'body', t('home.about.body'))} />
            <CmsLink to={section?.data?.cta_primary_link} fallback="about" className="btn-outline mt-10">{text(c, 'cta_primary', t('cta.aboutUs'))}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function ServicesSection({ section }: P) {
  const { t } = useTranslation('site');
  const { site, siteReady } = useSite();
  const c = section?.content;
  const services = site.navigation.services;
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('home.services.eyebrow'))} title={text(c, 'title', t('home.services.title'))}
          subtitle={text(c, 'subtitle', t('home.services.subtitle'))}
          action={<CmsLink to={section?.data?.cta_primary_link} fallback="services" className="btn-outline">{text(c, 'cta_primary', t('nav.allServices'))}<ArrowUpRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>} />
        {!siteReady && !services.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-96" />)}</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            {services.map((s, i) => (
              // Wide and narrow cards alternate; a last card alone on its row takes the full width.
              <Reveal key={s.id} className={i === services.length - 1 && i % 2 === 0 ? 'sm:col-span-2 lg:col-span-12' : [0, 3].includes(i % 4) ? 'lg:col-span-7' : 'lg:col-span-5'}>
                <ServiceCard service={s} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ProjectsSection({ section }: P) {
  const { t } = useTranslation('site');
  const path = usePath();
  const c = section?.content;
  const q = useProjects({ featured: true });
  const projects = q.data ?? [];
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('home.projects.eyebrow'))} title={text(c, 'title', t('home.projects.title'))}
          subtitle={text(c, 'subtitle')}
          action={projects.length > 0 ? <CmsLink to={section?.data?.cta_primary_link} fallback="projects" className="btn-outline">{text(c, 'cta_primary', t('cta.viewAllProjects'))}<ArrowUpRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink> : undefined} />
        {q.isLoading ? (
          <div className="grid gap-8 md:grid-cols-2"><Skeleton className="aspect-[16/10]" /><Skeleton className="aspect-[16/10]" /></div>
        ) : q.isError ? (
          <ErrorState onRetry={() => q.refetch()} />
        ) : projects.length === 0 ? (
          <EmptyState title={t('projects.emptyTitle')} body={t('projects.emptyBody')} variant="structure"
            action={<><Link to={path('quote')} className="btn-primary">{t('cta.requestQuote')}</Link><Link to={path('investment')} className="btn-outline">{t('cta.discoverInvestment')}</Link></>} />
        ) : (
          projects.length === 1 ? (
            <Reveal><FeaturedProject project={projects[0]} /></Reveal>
          ) : (
          <div className="grid gap-x-8 gap-y-14 md:grid-cols-2">
            {projects.slice(0, 4).map((p, i) => <Reveal key={p.id} delay={(i % 2) * 0.08}><ProjectCard project={p} large={i === 0} /></Reveal>)}
          </div>
          )
        )}
      </div>
    </section>
  );
}

export function WhySection({ section, items }: P & { items: CollectionItem[] }) {
  const { t } = useTranslation('site');
  const c = section?.content;
  if (!items.length && !section) return null;
  return (
    <section className="px-3 py-12 sm:px-5">
      <PhotoPanel image="/media/site/unsplash-carpenter-timber-beam.webp" className="mx-auto max-w-[1680px] py-16 sm:py-24">
        <div className="container-arch">
          <SectionHeading eyebrow={text(c, 'eyebrow', t('home.why.eyebrow'))} title={text(c, 'title', t('home.why.title'))} subtitle={text(c, 'subtitle')} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((it) => (
              <div key={it.id} className="glass-blur rounded-3xl p-6 sm:p-7">
                <ServiceIcon name={(it.data?.icon as string) ?? null} className="h-7 w-7 text-glow" />
                <h3 className="h4 mt-6">{it.title}</h3>
                {it.body && <p className="mt-2 text-base leading-relaxed text-mist/85">{it.body}</p>}
              </div>
            ))}
          </div>
        </div>
      </PhotoPanel>
    </section>
  );
}

export function ApproachSection({ section, items }: P & { items: CollectionItem[] }) {
  const { t } = useTranslation('site');
  const c = section?.content;
  if (!items.length) return null;
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('home.approach.eyebrow'))} title={text(c, 'title', t('home.approach.title'))} subtitle={text(c, 'subtitle')} />
        <ol className={clsx('grid gap-x-8 gap-y-10 sm:grid-cols-2', items.length % 5 === 0 ? 'lg:grid-cols-5' : items.length % 3 === 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-4')}>
          {items.map((it, i) => (
            <Reveal as="li" key={it.id} delay={i * 0.06}>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-glow text-lg font-medium text-ink">{i + 1}</span>
              <h3 className="h4 mt-5">{it.title}</h3>
              {it.body && <p className="mt-2 text-base leading-relaxed text-mist-dim">{it.body}</p>}
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function InvestmentTeaser({ section }: P) {
  const { t } = useTranslation('site');
  const { openGuide } = useSite();
  const c = section?.content;
  const image = imageUrl(section?.data?.image) ?? '/media/site/aframe-house-lakeside.webp';
  return (
    <section className="px-3 py-12 sm:px-5">
      <div className="relative isolate mx-auto flex min-h-[80svh] max-w-[1680px] items-end overflow-hidden rounded-[2rem] p-3 sm:p-6 lg:p-10">
        <img src={image} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="glass-blur max-w-2xl rounded-3xl p-6 sm:p-10">
          <p className="eyebrow">{text(c, 'eyebrow', t('home.investment.eyebrow'))}</p>
          <h2 className="mt-3">{text(c, 'title', t('home.investment.title'))}</h2>
          <p className="mt-5 text-[17px] leading-relaxed text-mist/90">{text(c, 'subtitle', text(c, 'body', t('home.investment.subtitle')))}</p>
          <p className="mt-4 flex items-center gap-2 text-[15px] text-mist/85"><MapPin className="h-4 w-4 shrink-0 text-glow" aria-hidden="true" />{t('home.investment.location')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CmsLink to={section?.data?.cta_primary_link} fallback="investment" actions={{ guide: openGuide }} className="btn-primary">{text(c, 'cta_primary', t('cta.discoverInvestment'))}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>
            <CmsLink to={section?.data?.cta_secondary_link} fallback="guide" actions={{ guide: openGuide }} className="btn-outline"><Download className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_secondary', t('cta.downloadGuide'))}</CmsLink>
          </div>
        </div>
      </div>
    </section>
  );
}

export function GallerySection({ section }: P) {
  const { t } = useTranslation('site');
  const c = section?.content;
  const q = useGallery('home');
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('home.gallery.eyebrow'))} title={text(c, 'title', t('home.gallery.title'))} subtitle={text(c, 'subtitle')} />
        {q.isLoading ? <Skeleton className="h-96" /> : <Gallery items={q.data ?? []} />}
      </div>
    </section>
  );
}

export function BlogSection({ section }: P) {
  const { t } = useTranslation('site');
  const c = section?.content;
  const q = useBlog({ per_page: 3 });
  const posts = q.data?.data ?? [];
  if (!q.isLoading && posts.length === 0) return null;
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('home.blog.eyebrow'))} title={text(c, 'title', t('home.blog.title'))}
          action={<CmsLink to={section?.data?.cta_primary_link} fallback="blog" className="btn-outline">{text(c, 'cta_primary', t('cta.allArticles'))}<ArrowUpRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>} />
        <div className="grid gap-10 md:grid-cols-3">
          {q.isLoading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="aspect-[16/14]" />)
            : posts.map((p, i) => <Reveal key={p.id} delay={i * 0.06}><PostCard post={p} /></Reveal>)}
        </div>
      </div>
    </section>
  );
}

export function FaqSection({ section, context = 'general' }: P & { context?: 'general' | 'investment' }) {
  const { t } = useTranslation('site');
  const c = section?.content;
  const q = useFaqs(context);
  const faqs = q.data ?? [];
  if (!q.isLoading && faqs.length === 0) return null;
  return (
    <section className="py-16 sm:py-24" id="faq">
      <div className="container-arch grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading eyebrow={text(c, 'eyebrow', t('home.faq.eyebrow'))} title={text(c, 'title', t('home.faq.title'))} subtitle={text(c, 'subtitle')} />
        </div>
        <Reveal className="lg:col-span-8">
          {q.isLoading ? <Skeleton className="h-80" /> : <FaqAccordion items={faqs} />}
        </Reveal>
      </div>
    </section>
  );
}

export function ContactCtaSection({ section }: P) {
  const { t } = useTranslation('site');
  const c = section?.content;
  return (
    <section className="px-3 pt-12 pb-5 sm:px-5">
      <PhotoPanel image="/media/site/aframe-cabins-waterside-dusk.webp" className="mx-auto max-w-[1680px] py-20 sm:py-32">
        <Reveal className="container-arch">
          <p className="eyebrow mb-3">{text(c, 'eyebrow', t('home.contact.eyebrow'))}</p>
          <h2 className="h1 max-w-4xl">{text(c, 'title', t('home.contact.title'))}</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-mist/90">{text(c, 'subtitle', text(c, 'body', t('home.contact.subtitle')))}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <CmsLink to={section?.data?.cta_primary_link} fallback="contact" className="btn-primary">{text(c, 'cta_primary', t('cta.contactTeam'))}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>
            <CmsLink to={section?.data?.cta_tertiary_link} fallback="phone" className="btn-light">{text(c, 'cta_tertiary', t('cta.callUs'))}</CmsLink>
            <CmsLink to={section?.data?.cta_secondary_link} fallback="whatsapp" className="btn-light">{text(c, 'cta_secondary', t('cta.whatsappUs'))}</CmsLink>
          </div>
        </Reveal>
      </PhotoPanel>
    </section>
  );
}
