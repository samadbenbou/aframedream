import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { usePage } from '../api';
import { usePath } from '../context';
import { isShown, text } from '../utils';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';
import { Prose } from '../components/Prose';
import { SectionHeading } from '../components/SectionHeading';
import { Img } from '../components/Img';
import { ServiceIcon } from '../components/ServiceIcon';
import { ContactCtaSection } from '../sections/HomeSections';
import { Skeleton } from '@/components/ui/Skeleton';

export default function AboutPage() {
  const { t } = useTranslation('site');
  const path = usePath();
  const q = usePage('about');
  const page = q.data;
  const s = (k: string) => page?.sections?.[k];
  const hero = s('hero')?.content;
  const team = page?.collections?.team_members ?? [];
  // Values written in the page section win; otherwise the shared "why choose us" list is shown.
  const ownValues = s('values')?.content?.items;
  const values: Array<{ id: number; title?: string | null; body?: string | null; data?: { icon?: unknown } }> = Array.isArray(ownValues) && ownValues.length
    ? (ownValues as Array<{ title?: string; text?: string }>).map((v, i) => ({ id: i, title: v.title, body: v.text }))
    : page?.collections?.why_choose ?? [];
  const stats = page?.collections?.stats ?? [];

  return (
    <>
      <Seo title={page?.seo?.title || text(hero, 'title', t('nav.about'))} description={page?.seo?.description || text(hero, 'subtitle')} />
      <PageHero eyebrow={text(hero, 'eyebrow', t('nav.about'))} title={text(hero, 'title', t('about.title'))} subtitle={text(hero, 'subtitle', t('about.subtitle'))}
        image={s('hero')?.data?.image ?? null} variant="structure" crumbs={[{ label: t('nav.about') }]} />

      {q.isLoading && <div className="container-arch py-20"><Skeleton className="h-64" /></div>}

      {s('story') && (
        <section className="bg-ivory py-24 sm:py-28">
          <div className="container-arch grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5"><SectionHeading eyebrow={text(s('story')?.content, 'eyebrow')} title={text(s('story')?.content, 'title')} /></div>
            <Reveal className="lg:col-span-7"><Prose source={text(s('story')?.content, 'body')} size="lg" /></Reveal>
          </div>
        </section>
      )}

      {stats.length > 0 && (
        <section className="border-y border-line bg-ivory">
          <div className="container-arch grid grid-cols-2 lg:grid-cols-4">
            {stats.map((st) => (
              <div key={st.id} className="border-line py-10 pe-6 [&:not(:last-child)]:border-e">
                <p className="text-4xl font-semibold text-charcoal" dir="ltr">{String(st.data?.value ?? '')}<span className="text-sage">{String(st.data?.unit ?? '')}</span></p>
                <p className="mt-2 text-[13px] text-taupe">{st.title}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {s('mission') && (
        <section className="bg-sand-light/40 py-24 sm:py-28">
          <div className="container-arch grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <Reveal><Img src={s('mission')?.data?.image} alt={text(s('mission')?.content, 'title')} variant="landscape" className="aspect-[4/3] w-full" /></Reveal>
            <div>
              <SectionHeading eyebrow={text(s('mission')?.content, 'eyebrow')} title={text(s('mission')?.content, 'title')} className="!mb-8" />
              <Reveal><Prose source={text(s('mission')?.content, 'body')} /></Reveal>
            </div>
          </div>
        </section>
      )}

      {s('values') && (
        <section className="bg-ivory py-24 sm:py-28">
          <div className="container-arch">
            <SectionHeading eyebrow={text(s('values')?.content, 'eyebrow', t('home.why.eyebrow'))} title={text(s('values')?.content, 'title', t('home.why.title'))} subtitle={text(s('values')?.content, 'subtitle')} />
            {text(s('values')?.content, 'body') && <Prose source={text(s('values')?.content, 'body')} className="mb-12 max-w-3xl" />}
            <div className={'grid gap-px border border-line bg-line sm:grid-cols-2 ' + (values.length % 4 === 0 ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
              {values.map((v) => (
                <div key={v.id} className="bg-ivory p-8">
                  {v.data && <ServiceIcon name={(v.data.icon as string) ?? null} className="mb-6 h-6 w-6 text-taupe" />}
                  <h3 className="text-lg font-semibold">{v.title}</h3>
                  {v.body && <p className="mt-3 text-[14px] leading-relaxed text-charcoal-soft">{v.body}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {s('team') && team.length > 0 && (
        <section className="border-t border-line bg-ivory py-24 sm:py-28">
          <div className="container-arch">
            <SectionHeading eyebrow={text(s('team')?.content, 'eyebrow', t('about.team'))} title={text(s('team')?.content, 'title', t('about.teamTitle'))} subtitle={text(s('team')?.content, 'subtitle')} />
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
              {team.map((m, i) => (
                <Reveal key={m.id} delay={i * 0.05}>
                  <Img src={m.data?.image as string | undefined} alt={m.title} variant="interior" className="aspect-[4/5] w-full" />
                  <h3 className="mt-5 text-lg font-semibold">{m.title}</h3>
                  {m.body && <p className="mt-2 text-[14px] leading-relaxed text-charcoal-soft">{m.body}</p>}
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-ivory pb-24">
        <div className="container-arch flex flex-wrap gap-3">
          <Link to={path('services')} className="btn-dark">{t('cta.exploreServices')}</Link>
          <Link to={path('investment')} className="btn-outline">{t('cta.discoverInvestment')}</Link>
        </div>
      </section>
      {isShown(page, 'contact_cta') && <ContactCtaSection section={s('contact_cta')} />}
    </>
  );
}
