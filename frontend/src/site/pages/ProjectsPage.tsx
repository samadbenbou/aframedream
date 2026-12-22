import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { usePage, useProjects } from '../api';
import { usePath, useSite } from '../context';
import { isShown, text } from '../utils';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { ProjectCard } from '../components/Cards';
import { EmptyState, ErrorState } from '../components/States';
import { ContactCtaSection } from '../sections/HomeSections';
import { Skeleton } from '@/components/ui/Skeleton';

export default function ProjectsPage() {
  const { t } = useTranslation('site');
  const path = usePath();
  const { site } = useSite();
  const page = usePage('projects').data;
  const q = useProjects();
  const [service, setService] = useState<number | 'all'>('all');
  const projects = q.data ?? [];
  const usedServices = useMemo(() => {
    const ids = new Set(projects.map((p) => p.service?.id).filter(Boolean));
    return site.navigation.services.filter((s) => ids.has(s.id));
  }, [projects, site.navigation.services]);
  const visible = service === 'all' ? projects : projects.filter((p) => p.service?.id === service);
  const hero = page?.sections?.hero?.content;

  return (
    <>
      <Seo title={page?.seo?.title || text(hero, 'title', t('nav.projects'))} description={page?.seo?.description || text(hero, 'subtitle', t('projects.subtitle'))} />
      <PageHero eyebrow={text(hero, 'eyebrow', t('nav.projects'))} title={text(hero, 'title', t('projects.title'))} subtitle={text(hero, 'subtitle', t('projects.subtitle'))}
        image={page?.sections?.hero?.data?.image || undefined} crumbs={[{ label: t('nav.projects') }]} />
      <section className="bg-ivory py-20 sm:py-24">
        <div className="container-arch">
          {usedServices.length > 1 && (
            <div className="mb-10 flex flex-wrap gap-2">
              {[{ id: 'all' as const, title: t('common.all') }, ...usedServices].map((s) => (
                <button key={s.id} type="button" onClick={() => setService(s.id)} aria-pressed={service === s.id}
                  className={clsx('border px-4 py-2 text-[12px] font-medium', service === s.id ? 'border-charcoal bg-charcoal text-ivory' : 'border-line hover:border-charcoal')}>{s.title}</button>
              ))}
            </div>
          )}
          {q.isLoading ? (
            <div className="grid gap-8 md:grid-cols-2"><Skeleton className="aspect-[4/3]" /><Skeleton className="aspect-[4/3]" /></div>
          ) : q.isError ? (
            <ErrorState onRetry={() => q.refetch()} />
          ) : visible.length === 0 ? (
            <EmptyState title={t('projects.emptyTitle')} body={t('projects.emptyBody')} variant="structure"
              action={<><Link to={path('quote')} className="btn-primary">{t('cta.requestQuote')}</Link><Link to={path('investment')} className="btn-outline">{t('cta.discoverInvestment')}</Link></>} />
          ) : (
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {visible.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 0.06}><ProjectCard project={p} /></Reveal>)}
            </div>
          )}
        </div>
      </section>
      {isShown(page, 'contact_cta') && <ContactCtaSection section={page?.sections?.contact_cta} />}
    </>
  );
}
