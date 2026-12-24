import { useTranslation } from 'react-i18next';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { PhotoPanel } from '../components/PhotoPanel';
import { ContactActions } from '../components/ContactActions';
import { SupportForm } from '../forms/SupportForm';

export default function SupportPage() {
  const { t } = useTranslation('site');
  return (
    <>
      <Seo title={t('support.title')} description={t('support.subtitle')} />
      <PageHero title={t('support.title')} subtitle={t('support.subtitle')} crumbs={[{ label: t('support.title') }]} compact />
      <section className="pb-24 pt-6 sm:pb-32">
        <div className="container-arch grid gap-12 lg:grid-cols-12">
          <PhotoPanel className="p-5 sm:p-10 lg:col-span-8">
            <h2 className="h3">{t('support.formTitle')}</h2>
            <p className="mt-2 mb-8 text-base text-mist/90">{t('support.formSubtitle')}</p>
            <SupportForm />
          </PhotoPanel>
          <aside className="lg:col-span-4">
            <h2 className="h4">{t('support.urgent')}</h2>
            <p className="mt-3 mb-6 text-base text-mist-dim">{t('support.urgentBody')}</p>
            <div className="flex flex-wrap gap-3"><ContactActions /></div>
          </aside>
        </div>
      </section>
    </>
  );
}
