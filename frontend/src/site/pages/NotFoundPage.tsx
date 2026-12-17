import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { usePath } from '../context';
import { Seo } from '../components/Seo';
import { ArchPlaceholder } from '@/components/ui/ArchPlaceholder';

export default function NotFoundPage() {
  const { t } = useTranslation('site');
  const path = usePath();
  return (
    <>
      <Seo title={t('notFound.title')} noindex />
      <section className="bg-ivory pb-24 pt-36 sm:pt-44">
        <div className="container-arch grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="eyebrow">404</p>
            <h1 className="mt-6 text-4xl font-semibold leading-tight text-charcoal sm:text-6xl">{t('notFound.title')}</h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-charcoal-soft">{t('notFound.body')}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link to={path('home')} className="btn-dark">{t('notFound.home')}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></Link>
              <Link to={path('services')} className="btn-outline">{t('cta.exploreServices')}</Link>
              <Link to={path('contact')} className="btn-outline">{t('nav.contact')}</Link>
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8"><ArchPlaceholder variant="structure" className="aspect-square w-full" /></div>
        </div>
      </section>
    </>
  );
}
