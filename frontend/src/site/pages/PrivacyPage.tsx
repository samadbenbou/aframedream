import { useTranslation } from 'react-i18next';
import { usePage } from '../api';
import { text } from '../utils';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { Prose } from '../components/Prose';
import { ErrorState } from '../components/States';
import { Skeleton } from '@/components/ui/Skeleton';

export default function PrivacyPage() {
  const { t } = useTranslation('site');
  const q = usePage('privacy');
  const s = q.data?.sections?.content ?? Object.values(q.data?.sections ?? {})[0];
  const c = s?.content;
  return (
    <>
      <Seo title={q.data?.seo?.title || text(c, 'title', t('footer.privacy'))} description={q.data?.seo?.description} />
      <PageHero title={text(c, 'title', t('footer.privacy'))} subtitle={text(c, 'subtitle')} crumbs={[{ label: t('footer.privacy') }]} compact />
      <section className="bg-ivory pb-24 pt-4 sm:pb-32">
        <div className="container-arch max-w-3xl">
          {q.isLoading ? <Skeleton className="h-96" /> : q.isError || !text(c, 'body') ? <ErrorState onRetry={() => q.refetch()} message={t('privacy.unavailable')} /> : <Prose source={text(c, 'body')} />}
        </div>
      </section>
    </>
  );
}
