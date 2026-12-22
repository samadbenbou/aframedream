import { useTranslation } from 'react-i18next';
import { usePage, useServices } from '../api';
import { useSite } from '../context';
import { isShown, text } from '../utils';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { ServiceCard } from '../components/Cards';
import { ErrorState } from '../components/States';
import { ContactCtaSection } from '../sections/HomeSections';
import { Skeleton } from '@/components/ui/Skeleton';

export default function ServicesPage() {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const page = usePage('services').data;
  const q = useServices();
  const services = q.data ?? site.navigation.services;
  const hero = page?.sections?.hero?.content;

  return (
    <>
      <Seo title={page?.seo?.title || text(hero, 'title', t('nav.services'))} description={page?.seo?.description || text(hero, 'subtitle', t('services.subtitle'))} />
      <PageHero eyebrow={text(hero, 'eyebrow', t('nav.services'))} title={text(hero, 'title', t('services.title'))} subtitle={text(hero, 'subtitle', t('services.subtitle'))}
        image={page?.sections?.hero?.data?.image || undefined} crumbs={[{ label: t('nav.services') }]} />
      <section className="bg-ivory py-20 sm:py-24">
        <div className="container-arch">
          {q.isLoading && !services.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-96" />)}</div>
          ) : q.isError && !services.length ? (
            <ErrorState onRetry={() => q.refetch()} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s, i) => <Reveal key={s.id} delay={(i % 3) * 0.06}><ServiceCard service={s} index={i} /></Reveal>)}
            </div>
          )}
        </div>
      </section>
      {isShown(page, 'contact_cta') && <ContactCtaSection section={page?.sections?.contact_cta} />}
    </>
  );
}
