import { Link } from 'react-router';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ArrowUpRight, Download } from 'lucide-react';
import type { CollectionItem, Section } from '@/lib/types';
import { usePath, useSite } from '../context';
import { text } from '../utils';
import { Reveal } from '../components/Reveal';
import { CmsLink } from '../components/CmsLink';
import { SectionHeading } from '../components/SectionHeading';
import { Prose } from '../components/Prose';
import { Img } from '../components/Img';
import { ServiceIcon } from '../components/ServiceIcon';
import { FeaturedProject, PostCard, ProjectCard, ServiceCard } from '../components/Cards';
import { FaqAccordion } from '../components/FaqAccordion';
import { Gallery } from '../components/Gallery';
import { EmptyState, ErrorState } from '../components/States';
import { Skeleton } from '@/components/ui/Skeleton';
import { useBlog, useFaqs, useGallery, useProjects } from '../api';

type P = { section?: Section; index?: string };

export function IntroSection({ section }: P) {
  const { t } = useTranslation('site');
  const c = section?.content;
  return (
    <section className="border-b border-line bg-ivory py-24 sm:py-32">
      <div className="container-arch grid gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-3"><p className="eyebrow">{text(c, 'eyebrow', t('home.intro.eyebrow'))}</p></Reveal>
        <Reveal className="lg:col-span-9" delay={0.05}>
          <p className="text-2xl font-medium leading-[1.4] tracking-tight text-charcoal sm:text-3xl lg:text-[2.6rem] lg:leading-[1.3]">
            {text(c, 'title', t('home.intro.title'))}
          </p>
          {text(c, 'body') && <Prose source={text(c, 'body')} className="mt-8 max-w-3xl" />}
        </Reveal>
      </div>
    </section>
  );
}

export function AboutSection({ section, index }: P) {
  const { t } = useTranslation('site');
  const c = section?.content;
  return (
    <section className="bg-ivory py-24 sm:py-32">
      <div className="container-arch grid items-center gap-12 lg:grid-cols-12 lg:gap-20">
        <Reveal className="lg:col-span-6">
          <Img src={section?.data?.image} alt={text(c, 'title', t('home.about.title'))} variant="interior" className="aspect-[4/5] w-full sm:aspect-[5/4] lg:aspect-[4/5]" />
        </Reveal>
        <div className="lg:col-span-6">
          <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('home.about.eyebrow'))} title={text(c, 'title', t('home.about.title'))} className="!mb-8" />
          <Reveal delay={0.1}>
            <Prose source={text(c, 'body', t('home.about.body'))} />
            <CmsLink to={section?.data?.cta_primary_link} fallback="about" className="btn-outline mt-10">{text(c, 'cta_primary', t('cta.aboutUs'))}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function ServicesSection({ section, index }: P) {
  const { t } = useTranslation('site');
  const { site, siteReady } = useSite();
  const c = section?.content;
  const services = site.navigation.services;
  return (
    <section className="border-t border-line bg-sand-light/40 py-24 sm:py-32">
      <div className="container-arch">
        <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('home.services.eyebrow'))} title={text(c, 'title', t('home.services.title'))}
          subtitle={text(c, 'subtitle', t('home.services.subtitle'))}
          action={<CmsLink to={section?.data?.cta_primary_link} fallback="services" className="btn-outline">{text(c, 'cta_primary', t('nav.allServices'))}<ArrowUpRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>} />
        {!siteReady && !services.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-96" />)}</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s, i) => <Reveal key={s.id} delay={(i % 3) * 0.06}><ServiceCard service={s} index={i} /></Reveal>)}
          </div>
        )}
      </div>
    </section>
  );
}

export function ProjectsSection({ section, index }: P) {
  const { t } = useTranslation('site');
  const path = usePath();
  const c = section?.content;
  const q = useProjects({ featured: true });
  const projects = q.data ?? [];
  return (
    <section className="bg-ivory py-24 sm:py-32">
      <div className="container-arch">
        <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('home.projects.eyebrow'))} title={text(c, 'title', t('home.projects.title'))}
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

export function WhySection({ section, items, index }: P & { items: CollectionItem[] }) {
  const { t } = useTranslation('site');
  const c = section?.content;
  if (!items.length && !section) return null;
  return (
    <section className="bg-charcoal py-24 text-ivory sm:py-32">
      <div className="container-arch">
        <div className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-sage">{index && <span className="me-3 text-ivory/50">{index}</span>}{text(c, 'eyebrow', t('home.why.eyebrow'))}</p>
            <h2 className="mt-6 text-3xl font-semibold leading-tight sm:text-4xl">{text(c, 'title', t('home.why.title'))}</h2>
            {text(c, 'subtitle') && <p className="mt-6 text-[15px] leading-relaxed text-ivory/70">{text(c, 'subtitle')}</p>}
          </Reveal>
          <div className="grid gap-px bg-ivory/10 sm:grid-cols-2 lg:col-span-8">
            {items.map((it, i) => (
              <Reveal key={it.id} delay={(i % 2) * 0.06} className="bg-charcoal p-8 sm:p-10">
                <ServiceIcon name={(it.data?.icon as string) ?? null} className="h-6 w-6 text-sage" />
                <h3 className="mt-8 text-lg font-semibold">{it.title}</h3>
                {it.body && <p className="mt-3 text-[14px] leading-relaxed text-ivory/65">{it.body}</p>}
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ApproachSection({ section, items, index }: P & { items: CollectionItem[] }) {
  const { t } = useTranslation('site');
  const c = section?.content;
  if (!items.length) return null;
  return (
    <section className="bg-ivory py-24 sm:py-32">
      <div className="container-arch">
        <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('home.approach.eyebrow'))} title={text(c, 'title', t('home.approach.title'))} subtitle={text(c, 'subtitle')} />
        <ol className={clsx('grid border-t border-charcoal/80 sm:grid-cols-2', items.length % 5 === 0 ? 'lg:grid-cols-5' : items.length % 3 === 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-4')}>
          {items.map((it, i) => (
            <Reveal as="li" key={it.id} delay={i * 0.06} className="relative border-b border-line pb-10 pt-8 sm:pe-8 lg:border-b-0">
              <span className="absolute -top-[5px] start-0 h-[9px] w-[9px] rounded-full bg-charcoal" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.22em] text-sage">{String(i + 1).padStart(2, '0')}</p>
              <h3 className="mt-4 text-lg font-semibold text-charcoal">{it.title}</h3>
              {it.body && <p className="mt-3 text-[14px] leading-relaxed text-charcoal-soft">{it.body}</p>}
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function InvestmentTeaser({ section, index }: P) {
  const { t } = useTranslation('site');
  const { openGuide } = useSite();
  const c = section?.content;
  return (
    <section className="relative overflow-hidden bg-sand py-24 sm:py-32">
      <div className="container-arch grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-6">
          <p className="eyebrow">{index && <span className="me-3 text-charcoal/50">{index}</span>}{text(c, 'eyebrow', t('home.investment.eyebrow'))}</p>
          <h2 className="mt-6 text-3xl font-semibold leading-tight text-charcoal sm:text-5xl">{text(c, 'title', t('home.investment.title'))}</h2>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-charcoal-soft sm:text-base">{text(c, 'subtitle', text(c, 'body', t('home.investment.subtitle')))}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <CmsLink to={section?.data?.cta_primary_link} fallback="investment" actions={{ guide: openGuide }} className="btn-dark">{text(c, 'cta_primary', t('cta.discoverInvestment'))}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>
            <CmsLink to={section?.data?.cta_secondary_link} fallback="guide" actions={{ guide: openGuide }} className="btn-outline"><Download className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_secondary', t('cta.downloadGuide'))}</CmsLink>
          </div>
        </Reveal>
        <Reveal className="lg:col-span-6" delay={0.1}>
          <Img src={section?.data?.image} alt={text(c, 'title', t('home.investment.title'))} variant="landscape" className="aspect-[4/3] w-full" />
          <p className="mt-4 text-[12px] text-charcoal-soft">{t('home.investment.location')}</p>
        </Reveal>
      </div>
    </section>
  );
}

export function GallerySection({ section, index }: P) {
  const { t } = useTranslation('site');
  const c = section?.content;
  const q = useGallery('home');
  return (
    <section className="bg-ivory py-24 sm:py-32">
      <div className="container-arch">
        <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('home.gallery.eyebrow'))} title={text(c, 'title', t('home.gallery.title'))} subtitle={text(c, 'subtitle')} />
        {q.isLoading ? <Skeleton className="h-96" /> : <Gallery items={q.data ?? []} />}
      </div>
    </section>
  );
}

export function BlogSection({ section, index }: P) {
  const { t } = useTranslation('site');
  const c = section?.content;
  const q = useBlog({ per_page: 3 });
  const posts = q.data?.data ?? [];
  if (!q.isLoading && posts.length === 0) return null;
  return (
    <section className="border-t border-line bg-ivory py-24 sm:py-32">
      <div className="container-arch">
        <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('home.blog.eyebrow'))} title={text(c, 'title', t('home.blog.title'))}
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

export function FaqSection({ section, index, context = 'general' }: P & { context?: 'general' | 'investment' }) {
  const { t } = useTranslation('site');
  const c = section?.content;
  const q = useFaqs(context);
  const faqs = q.data ?? [];
  if (!q.isLoading && faqs.length === 0) return null;
  return (
    <section className="bg-sand-light/40 py-24 sm:py-32" id="faq">
      <div className="container-arch grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('home.faq.eyebrow'))} title={text(c, 'title', t('home.faq.title'))} subtitle={text(c, 'subtitle')} />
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
    <section className="bg-taupe py-24 text-ivory sm:py-28">
      <div className="container-arch grid items-end gap-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-7">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-sand">{text(c, 'eyebrow', t('home.contact.eyebrow'))}</p>
          <h2 className="mt-6 text-3xl font-semibold leading-tight sm:text-5xl">{text(c, 'title', t('home.contact.title'))}</h2>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-ivory/80">{text(c, 'subtitle', text(c, 'body', t('home.contact.subtitle')))}</p>
        </Reveal>
        <Reveal className="flex flex-col gap-3 lg:col-span-5 lg:items-end" delay={0.08}>
          <CmsLink to={section?.data?.cta_primary_link} fallback="contact" className="btn bg-ivory text-charcoal hover:bg-charcoal hover:text-ivory">{text(c, 'cta_primary', t('cta.contactTeam'))}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>
          <div className="flex flex-wrap gap-3">
            <CmsLink to={section?.data?.cta_tertiary_link} fallback="phone" className="btn-light">{text(c, 'cta_tertiary', t('cta.callUs'))}</CmsLink>
            <CmsLink to={section?.data?.cta_secondary_link} fallback="whatsapp" className="btn-light">{text(c, 'cta_secondary', t('cta.whatsappUs'))}</CmsLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
