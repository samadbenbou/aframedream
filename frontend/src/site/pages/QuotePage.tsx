import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { usePage } from '../api';
import { text } from '../utils';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { PhotoPanel } from '../components/PhotoPanel';
import { Reveal } from '../components/Reveal';
import { ContactActions } from '../components/ContactActions';
import { cabinMessage } from '../sections/cabin';
import { LeadForm } from '../forms/LeadForm';

export default function QuotePage() {
  const { t } = useTranslation('site');
  const [params] = useSearchParams();
  const serviceId = Number(params.get('service')) || null;
  const cms = usePage('quote').data;
  const hero = cms?.sections?.hero?.content;
  const steps = t('quote.steps', { returnObjects: true }) as unknown;
  const list = Array.isArray(steps) ? (steps as string[]) : [];
  return (
    <>
      <Seo title={cms?.seo?.title || text(hero, 'title', t('cta.requestQuote'))} description={cms?.seo?.description || text(hero, 'subtitle', t('quote.subtitle'))} />
      <PageHero eyebrow={text(hero, 'eyebrow', t('cta.requestQuote'))} title={text(hero, 'title', t('quote.title'))} subtitle={text(hero, 'subtitle', t('quote.subtitle'))} crumbs={[{ label: t('cta.requestQuote') }]} compact />
      <section className="pb-24 pt-6 sm:pb-32">
        <div className="container-arch grid gap-14 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <h2 className="h3">{t('quote.howTitle')}</h2>
            <ol className="mt-6 space-y-5">
              {list.map((s, i) => (
                <li key={i} className="flex gap-4 text-base leading-relaxed text-mist-dim">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-glow text-[15px] font-medium text-ink">{i + 1}</span>{s}
                </li>
              ))}
            </ol>
            <p className="mt-8 flex gap-2 text-[15px] text-mist-dim"><Check className="mt-0.5 h-4 w-4 shrink-0 text-glow" aria-hidden="true" />{t('quote.free')}</p>
            <div className="mt-10 border-t border-white/12 pt-8"><p className="mb-4 text-[15px] text-mist-dim">{t('quote.preferTalk')}</p><ContactActions /></div>
          </Reveal>
          <Reveal className="lg:col-span-7 lg:col-start-6" delay={0.06}>
            <PhotoPanel className="p-5 sm:p-10"><LeadForm variant="quote" defaultServiceId={serviceId} defaultLocation={params.get('location') ?? undefined} defaultMessage={cabinMessage(params, t)} /></PhotoPanel>
          </Reveal>
        </div>
      </section>
    </>
  );
}
