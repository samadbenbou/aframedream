import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { BookOpen, Check } from 'lucide-react';
import { usePage } from '../api';
import { usePath } from '../context';
import { text } from '../utils';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { PhotoPanel } from '../components/PhotoPanel';
import { Reveal } from '../components/Reveal';
import { GuideForm } from '../forms/GuideForm';

export default function GuidePage() {
  const { t } = useTranslation('site');
  const path = usePath();
  const cms = usePage('guide').data;
  const hero = cms?.sections?.hero?.content;
  const contents = ['concept', 'location', 'market', 'process'];
  // CMS body is Markdown ("Inside the guide:" + "- item" lines); reuse its list items in the aside.
  const cmsList = text(hero, 'body').split('\n').filter((l) => /^\s*[-*]\s+/.test(l)).map((l) => l.replace(/^\s*[-*]\s+/, '').replace(/\*\*/g, ''));
  return (
    <>
      <Seo title={cms?.seo?.title || text(hero, 'title', t('guide.modalTitle'))} description={cms?.seo?.description || text(hero, 'subtitle', t('guide.intro'))} />
      <PageHero eyebrow={text(hero, 'eyebrow', t('guide.eyebrow'))} title={text(hero, 'title', t('guide.modalTitle'))} subtitle={text(hero, 'subtitle', t('guide.intro'))}
        crumbs={[{ label: t('nav.investment'), to: path('investment') }, { label: t('guide.modalTitle') }]} compact />
      <section className="pb-24 pt-6 sm:pb-32">
        <div className="container-arch grid gap-14 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <div className="glass p-8">
              <BookOpen className="h-7 w-7 text-glow" strokeWidth={1.4} aria-hidden="true" />
              <p className="mt-6 text-lg font-medium">{t('guide.asideTitle')}</p>
              <ul className="mt-6 space-y-3">
                {(cmsList.length ? cmsList : contents.map((k) => t(`guide.contents.${k}`))).map((line, i) => (
                  <li key={i} className="flex gap-3 text-base text-mist-dim"><Check className="mt-0.5 h-4 w-4 shrink-0 text-glow" aria-hidden="true" />{line}</li>
                ))}
              </ul>
            </div>
            <p className="mt-6 text-[15px] leading-relaxed text-mist-dim">{t('guide.note')}</p>
            <Link to={path('investment')} className="btn-outline mt-6">{t('cta.discoverInvestment')}</Link>
          </Reveal>
          <Reveal className="lg:col-span-7 lg:col-start-6" delay={0.06}>
            <PhotoPanel className="p-5 sm:p-10"><GuideForm /></PhotoPanel>
          </Reveal>
        </div>
      </section>
    </>
  );
}
