import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CalendarDays, Download, ExternalLink, Info, MapPin, MessageSquareText } from 'lucide-react';
import { formatNumber, type Locale } from '@/lib/locales';
import type { CollectionItem, MarketIndicatorData, MarketSeriesData, PageData, Section } from '@/lib/types';
import { useBlog, usePage, useFaqs, useGallery } from '../api';
import { useCabinPath, usePath, useSite } from '../context';
import { text, imageUrl } from '../utils';
import { Seo } from '../components/Seo';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Prose } from '../components/Prose';
import { PostCard } from '../components/Cards';
import { CmsLink } from '../components/CmsLink';
import { Img } from '../components/Img';
import { PhotoPanel } from '../components/PhotoPanel';
import { ServiceIcon } from '../components/ServiceIcon';
import { FaqAccordion } from '../components/FaqAccordion';
import { Gallery } from '../components/Gallery';
import { Modal } from '../components/Modal';
import { LeadForm } from '../forms/LeadForm';
import { BookingLink } from '../components/BookingLink';
import { BookingCalendar } from '../investment/BookingCalendar';
import { WhatsAppIcon } from '@/components/icons/Social';
import { Skeleton } from '@/components/ui/Skeleton';
import { CabinTour } from '../investment/tour/CabinTour';
import { DEFAULT_SIZE } from '../investment/tour/tour';
import { RouteMap } from '../investment/RouteMap';
import { KpiCard } from '../investment/KpiCard';
import { SeriesChart } from '../investment/Charts';
import { fallbackIndicators, fallbackSeries } from '../investment/marketData';

type FallbackItem = { title: string; text: string; icon?: string };
/** Also the sections this page can show; the last three are hidden until they are switched on in the admin. */
const DEFAULT_ORDER = ['hero', 'brief', 'model', 'build', 'tour', 'market', 'location', 'land', 'abroad', 'process', 'booking', 'who', 'faq', 'cta', 'disclaimer', 'overview', 'features', 'gallery'];

function useCollectionOr(page: PageData | undefined, group: string, fallbackKey: string): CollectionItem[] {
  const { t } = useTranslation('site');
  const fromCms = page?.collections?.[group];
  return useMemo(() => {
    if (fromCms && fromCms.length) return fromCms;
    const raw = t(fallbackKey, { returnObjects: true }) as unknown;
    if (!Array.isArray(raw)) return [];
    return (raw as FallbackItem[]).map((it, i) => ({ id: -(i + 1), group, title: it.title, body: it.text, data: { icon: it.icon } }));
  }, [fromCms, t, group, fallbackKey]);
}

const BLOG_CATEGORY: Record<Locale, string> = { fr: 'investissement', ar: 'investment', en: 'investment', es: 'inversion' };

type Modals = 'discuss' | 'meeting' | null;
type P = { s?: Section; page?: PageData; open: (m: Modals) => void };

export default function InvestmentPage() {
  const { t } = useTranslation('site');
  const q = usePage('investment');
  const page = q.data;
  const [modal, setModal] = useState<Modals>(null);
  const hero = page?.sections?.hero?.content;
  const { site } = useSite();
  // "Book a meeting" goes to the online calendar when there is one, otherwise to the request form.
  const open = (m: Modals) => {
    const booking = m === 'meeting' && site.contact.booking_url ? document.getElementById('booking') : null;
    if (booking) booking.scrollIntoView({ behavior: 'smooth' });
    else setModal(m);
  };

  const order = useMemo(() => {
    // Order and visibility come from the CMS; the default structure is only used until it answers.
    return page ? page.order.filter((k) => DEFAULT_ORDER.includes(k)) : DEFAULT_ORDER.slice(0, -3);
  }, [page]);

  const render: Record<string, (p: P) => ReactNode> = {
    hero: InvestHero, brief: BriefSection, build: BuildSection, land: LandSection, abroad: AbroadSection, who: WhoSection, overview: OverviewSection, tour: TourSection, model: ModelSection, location: LocationSection, market: MarketSection,
    disclaimer: Disclaimer, features: FeaturesSection, gallery: InvestGallery, process: ProcessSection, booking: BookingSection, faq: InvestFaq, cta: FinalCta,
  };

  return (
    <>
      <Seo title={page?.seo?.title || text(hero, 'seo_title', t('investment.seoTitle'))}
        description={page?.seo?.description || text(hero, 'seo_description', t('investment.seoDescription'))} image={page?.seo?.image} />
      {order.map((key) => {
        const C = render[key];
        if (key === 'booking' && !site.contact.booking_url) return null;
        return <C key={key} s={page?.sections?.[key]} page={page} open={open} />;
      })}
      {(['discuss', 'meeting'] as const).map((m) => (
        <Modal key={m} open={modal === m} onClose={() => setModal(null)} title={t(`investment.modals.${m}Title`)} size="lg">
          <div className="p-6 pt-14 sm:p-10">
            <p className="eyebrow">{t('nav.investment')}</p>
            <h2 className="h3 mt-3">{t(`investment.modals.${m}Title`)}</h2>
            <p className="mb-8 mt-3 max-w-xl text-base leading-relaxed text-mist-dim">{t(`investment.modals.${m}Intro`)}</p>
            {m === 'meeting' && <BookingLink className="-mt-4 mb-8" />}
            <LeadForm variant={m === 'discuss' ? 'investment' : 'meeting'} compact />
          </div>
        </Modal>
      ))}
    </>
  );
}

function InvestHero({ s, open }: P) {
  const { t } = useTranslation('site');
  const { openGuide } = useSite();
  const c = s?.content;
  const actions = { guide: openGuide, contact: () => open('discuss'), meeting: () => open('meeting') };
  const image = imageUrl(s?.data?.image) ?? '/media/site/aframe-cabins-waterside-dusk.webp';
  return (
    <section className="relative isolate flex min-h-svh items-end pt-36 pb-14 sm:pb-20">
      <div className="absolute inset-0 -z-10 overflow-hidden rounded-b-[2rem] sm:rounded-b-[3rem]">
        <img src={image} alt="" className="h-full w-full object-cover" fetchPriority="high" />
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/45 to-ink/25" aria-hidden="true" />
      </div>
      <div className="container-arch w-full">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">{text(c, 'eyebrow', t('investment.hero.eyebrow'))}</p>
          <h1 className="mt-3">{text(c, 'title', t('investment.hero.title'))}</h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-mist-dim sm:text-lg">{text(c, 'subtitle', t('investment.hero.subtitle'))}</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <CmsLink to={s?.data?.cta_primary_link} fallback="guide" actions={actions} className="btn-primary"><Download className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_primary', t('cta.downloadGuide'))}</CmsLink>
            <CmsLink to={s?.data?.cta_secondary_link} fallback="contact" actions={actions} className="btn-light"><MessageSquareText className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_secondary', t('investment.hero.discuss'))}</CmsLink>
            <CmsLink to={s?.data?.cta_tertiary_link} fallback="meeting" actions={actions} className="btn-light"><CalendarDays className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_tertiary', t('investment.hero.meeting'))}</CmsLink>
          </div>
          <p className="mt-10 inline-flex items-center gap-2 text-[13px] font-medium text-mist-dim">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{t('investment.hero.location')}
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/** The project in a few figures: the title of each item is the figure. */
function BriefSection({ s, page }: P) {
  const items = page?.collections?.investment_facts ?? [];
  if (!items.length) return null;
  return (
    <section className="py-16 sm:py-24" id="brief">
      <div className="container-arch">
        <SectionHeading eyebrow={text(s?.content, 'eyebrow')} title={text(s?.content, 'title')} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((it, i) => (
            <Reveal as="li" key={it.id} delay={(i % 4) * 0.05} className="glass p-7">
              <ServiceIcon name={it.data?.icon} className="h-6 w-6 text-mist-dim" />
              <p className="mt-6 text-[2.5rem] font-semibold leading-none text-glow">{it.title}</p>
              {it.body && <p className="mt-4 text-base leading-relaxed text-mist-dim">{it.body}</p>}
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The same cabin at each construction stage. */
function BuildSection({ s, page, open }: P) {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const items = page?.collections?.build_stages ?? [];
  if (!items.length) return null;
  const range = (kind: 'cost' | 'weeks', d: Record<string, any> | null) => {
    const values = [...new Set([Number(d?.[`${kind}_min`]), Number(d?.[`${kind}_max`])].filter((n) => n > 0))];
    return values.length ? t(`investment.stages.${kind}Range`, { range: values.map((n) => formatNumber(n, locale)).join(' – '), count: Math.max(...values) }) : null;
  };
  const keys = ['cost_min', 'cost_max', 'weeks_min', 'weeks_max'];
  const complete = items.every((it) => keys.every((k) => Number(it.data?.[k]) > 0));
  const total = complete ? Object.fromEntries(keys.map((k) => [k, items.reduce((sum, it) => sum + Number(it.data[k]), 0)])) : null;
  return (
    <section className="scroll-mt-20 py-16 sm:py-24" id="build">
      <div className="container-arch">
        <SectionHeading eyebrow={text(s?.content, 'eyebrow')} title={text(s?.content, 'title')} subtitle={text(s?.content, 'subtitle')} />
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <Reveal as="li" key={it.id} delay={(i % 3) * 0.05} className="glass flex flex-col overflow-hidden">
              <Img src={it.data?.image} alt={it.title} width={1440} height={900} className="aspect-[8/5] w-full" />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-glow text-ink"><ServiceIcon name={it.data?.icon} className="h-5 w-5" /></span>
                  <h3 className="h4">{i + 1}. {it.title}</h3>
                </div>
                {it.body && <p className="mt-4 text-base leading-relaxed text-mist-dim">{it.body}</p>}
                <StageFacts cost={range('cost', it.data)} time={range('weeks', it.data)} />
              </div>
            </Reveal>
          ))}
        </ol>
        {total && (
          <div className="glass mt-6 p-6 sm:p-8">
            <h3 className="h4">{t('investment.stages.total')}</h3>
            <StageFacts cost={range('cost', total)} time={range('weeks', total)} />
          </div>
        )}
        {text(s?.content, 'note') && <p className="mt-5 max-w-3xl text-[13px] leading-relaxed text-mist/90">{text(s?.content, 'note')}</p>}
        <GuideButtons open={open} label={t('investment.hero.discuss')} />
      </div>
    </section>
  );
}

function StageFacts({ cost, time }: { cost: string | null; time: string | null }) {
  const { t } = useTranslation('site');
  const facts = [{ key: 'cost', icon: 'coins', value: cost }, { key: 'time', icon: 'clock', value: time }].filter((f) => f.value);
  if (!facts.length) return null;
  return (
    <dl className="mt-auto space-y-3 pt-5">
      {facts.map((f) => (
        <div key={f.key} className="flex items-start gap-3">
          <ServiceIcon name={f.icon} className="mt-1 h-4 w-4 shrink-0 text-glow" />
          <div>
            <dt className="text-[13px] text-mist-dim">{t(`investment.stages.${f.key}`)}</dt>
            <dd className="font-medium">{f.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

function GuideButtons({ open, label }: { open: P['open']; label: string }) {
  const { t } = useTranslation('site');
  const { openGuide } = useSite();
  return (
    <div className="mt-12 flex flex-col gap-3 sm:flex-row">
      <button type="button" onClick={openGuide} className="btn-primary"><Download className="h-4 w-4" aria-hidden="true" />{t('cta.downloadGuide')}</button>
      <button type="button" onClick={() => open('discuss')} className="btn-outline"><MessageSquareText className="h-4 w-4" aria-hidden="true" />{label}</button>
    </div>
  );
}

function AbroadSection(p: P) {
  return <PointsSection {...p} id="abroad" group="investor_abroad" />;
}

/** Areas and land rules. */
function LandSection(p: P) {
  return <PointsSection {...p} id="land" group="project_land" />;
}

function PointsSection({ s, page, id, group }: P & { id: string; group: string }) {
  const c = s?.content;
  const items = page?.collections?.[group] ?? [];
  if (!items.length) return null;
  return (
    <section className="py-16 sm:py-24" id={id}>
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow')} title={text(c, 'title')} subtitle={text(c, 'subtitle')} />
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((it, i) => (
            <Reveal key={it.id} delay={(i % 2) * 0.05} className="glass p-7 sm:p-8">
              <ServiceIcon name={it.data?.icon} className="h-6 w-6 text-glow" />
              <h3 className="h4 mt-6">{it.title}</h3>
              {it.body && <p className="mt-3 text-base leading-relaxed text-mist-dim">{it.body}</p>}
            </Reveal>
          ))}
        </div>
        {text(c, 'note') && <p className="mt-6 text-[13px] text-mist-dim">{text(c, 'note')}</p>}
      </div>
    </section>
  );
}

function WhoSection({ s, page }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const team = page?.collections?.team_members ?? [];
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.who.eyebrow'))} title={text(c, 'title', t('investment.who.title'))} className="mb-0" />
        </div>
        <Reveal className="lg:col-span-6 lg:col-start-7" delay={0.06}>
          <Prose source={text(c, 'body', t('investment.who.body'))} size="lg" />
        </Reveal>
      </div>
      {team.length > 0 && (
        <div className="container-arch mt-20">
          <h3 className="mb-8">{t('about.teamTitle')}</h3>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((m, i) => (
              <Reveal key={m.id} delay={(i % 4) * 0.05}>
                <Img src={m.data?.image ?? m.data?.photo} alt={m.title ?? ''} variant="interior" className="aspect-[4/5] w-full rounded-3xl" />
                <p className="mt-4 font-medium text-mist">{m.title}</p>
                {m.data?.role && <p className="text-[15px] text-mist-dim">{m.data.role}</p>}
              </Reveal>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function OverviewSection({ s, page }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const items = useCollectionOr(page, 'project_highlights', 'investment.fallback.highlights');
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.overview.eyebrow'))} title={text(c, 'title', t('investment.overview.title'))} className="mb-0" />
          </div>
          <Reveal className="lg:col-span-6 lg:col-start-7" delay={0.06}><Prose source={text(c, 'body', t('investment.overview.body'))} /></Reveal>
        </div>
        {items.length > 0 && (
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((it, i) => (
              <Reveal key={it.id} delay={(i % 4) * 0.04} className="glass p-7">
                <ServiceIcon name={it.data?.icon} className="h-6 w-6 text-mist-dim" />
                <h3 className="h4 mt-6">{it.title}</h3>
                {it.body && <p className="mt-2 text-[15px] leading-relaxed text-mist-dim">{it.body}</p>}
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function TourSection({ s }: P) {
  const { t } = useTranslation('site');
  const [size, setSize] = useState(DEFAULT_SIZE);
  const c = s?.content;
  return (
    <section className="scroll-mt-20 py-16 sm:py-24" id="tour">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.tour.eyebrow'))} title={text(c, 'title', t('investment.tour.title'))} subtitle={text(c, 'subtitle', t('investment.tour.subtitle'))} />
        <CabinTour size={size} onSize={setSize} />
      </div>
    </section>
  );
}

function ModelSection({ s }: P) {
  const { t } = useTranslation('site');
  const cabin = useCabinPath();
  const c = s?.content;
  const items = c?.items?.length ? c.items : t('investment.model.items', { returnObjects: true }) as Array<{ title: string; text: string }>;
  return (
    <section className="py-16 sm:py-24" id="model">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.model.eyebrow'))} title={text(c, 'title', t('investment.model.title'))} subtitle={text(c, 'subtitle')} />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((it, i) => (
            <Reveal as="li" key={i} delay={(i % 4) * 0.05} className="glass p-7">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-glow font-medium text-ink" aria-hidden="true">{i + 1}</span>
              <h3 className="h4 mt-6">{it.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-mist-dim">{it.text}</p>
            </Reveal>
          ))}
        </ol>
        <p className="mt-8 text-base text-mist-dim">
          {t('investment.ownCabin.text')} <Link to={`${cabin}#cabin`} className="text-mist underline underline-offset-4 hover:text-glow">{t('investment.ownCabin.link')}</Link>
        </p>
      </div>
    </section>
  );
}

function LocationSection({ s, page }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const items = useCollectionOr(page, 'location_highlights', 'investment.fallback.location');
  const query = typeof s?.data?.map_query === 'string' ? s.data.map_query : 'RN8 Marrakech Essaouira, Morocco';
  return (
    <section className="py-16 sm:py-24" id="location">
      <div className="container-arch grid items-start gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.location.eyebrow'))} title={text(c, 'title', t('investment.location.title'))} />
          <Prose source={text(c, 'body', t('investment.location.body'))} />
          {items.length > 0 && (
            <ul className="mt-10 border-t border-white/12">
              {items.map((it) => (
                <li key={it.id} className="flex gap-4 border-b border-white/12 py-5">
                  <ServiceIcon name={it.data?.icon ?? 'map-pin'} className="mt-0.5 h-5 w-5 shrink-0 text-mist-dim" />
                  <div>
                    <p className="text-[17px] font-medium text-mist">{it.title}</p>
                    {it.body && <p className="mt-1 text-[15px] leading-relaxed text-mist-dim">{it.body}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Reveal className="lg:sticky lg:top-28 lg:col-span-7" delay={0.08}>
          <RouteMap label={text(c, 'map_label', t('investment.map.title'))} />
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-[15px] font-medium text-mist-dim underline decoration-white/40 underline-offset-4 hover:text-mist">
            {t('investment.map.openMaps')}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function MarketSection({ s, page }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const cmsInd = page?.collections?.market_indicators as CollectionItem<MarketIndicatorData>[] | undefined;
  const cmsSeries = page?.collections?.market_series as CollectionItem<MarketSeriesData>[] | undefined;
  const indicators = cmsInd?.length ? cmsInd : fallbackIndicators(t);
  const series = cmsSeries?.length ? cmsSeries : fallbackSeries(t);
  const scopeOrder = ['national', 'marrakech', 'essaouira'];
  const rank = (sc?: string) => { const i = scopeOrder.indexOf(sc ?? 'national'); return i < 0 ? scopeOrder.length : i; };
  const sorted = [...indicators].sort((a, b) => rank(a.data.scope) - rank(b.data.scope));
  const scopeLabel = (sc?: string) => t(`investment.market.scopes.${scopeOrder.includes(sc ?? 'national') ? (sc ?? 'national') : 'other'}`);

  return (
    <section className="py-16 sm:py-24" id="market">
      <div className="container-arch">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.market.eyebrow'))} title={text(c, 'title', t('investment.market.title'))} className="mb-0" />
          </div>
          <Reveal className="lg:col-span-5 lg:col-start-8" delay={0.06}>
            <p className="text-[17px] leading-relaxed text-mist-dim">{text(c, 'body', t('investment.market.body'))}</p>
          </Reveal>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((it, i) => <Reveal key={it.id} delay={(i % 3) * 0.05}><KpiCard item={it} scope={scopeLabel(it.data.scope)} /></Reveal>)}
        </div>

        {series.length > 0 && (
          <div className="mt-16 grid gap-6 lg:grid-cols-2">
            {series.map((sr) => (
              <Reveal key={sr.id}><SeriesChart title={sr.title ?? ''} note={sr.body} series={sr.data} /></Reveal>
            ))}
          </div>
        )}

        <p className="mt-10 flex max-w-4xl gap-3 text-[13px] leading-relaxed text-mist-dim">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-mist-dim" aria-hidden="true" />
          {text(c, 'note', t('investment.market.note'))}
        </p>
      </div>
    </section>
  );
}

function Disclaimer({ s }: P) {
  const { t } = useTranslation('site');
  return (
    <section className="py-12 sm:py-16">
      <div className="container-arch">
        <div className="glass flex gap-4 p-6 sm:p-8">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-mist-dim" aria-hidden="true" />
          <div>
            <h2 className="h6">{t('investment.disclaimerTitle')}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-mist-dim">{text(s?.content, 'body', t('investment.disclaimer'))}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturesSection({ s, page }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const items = useCollectionOr(page, 'investment_features', 'investment.fallback.features');
  return (
    <section className="py-24 text-mist sm:py-32">
      <div className="container-arch">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-[13px] font-medium text-glow">{text(c, 'eyebrow', t('investment.features.eyebrow'))}</p>
            <h2 className="mt-6">{text(c, 'title', t('investment.features.title'))}</h2>
          </div>
          <p className="self-end text-[17px] leading-relaxed text-mist-dim lg:col-span-5 lg:col-start-8">{text(c, 'subtitle', t('investment.features.subtitle'))}</p>
        </div>
        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <Reveal key={it.id} delay={(i % 3) * 0.05} className="glass p-7 sm:p-8">
              <ServiceIcon name={it.data?.icon} className="h-6 w-6 text-glow" />
              <h3 className="h4 mt-8">{it.title}</h3>
              {it.body && <p className="mt-3 text-base leading-relaxed text-mist-dim">{it.body}</p>}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function InvestGallery({ s }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const q = useGallery('investment');
  return (
    <section className="py-16 sm:py-24" id="gallery">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.gallery.eyebrow'))} title={text(c, 'title', t('investment.gallery.title'))} subtitle={text(c, 'subtitle', t('investment.gallery.subtitle'))} />
        {q.isLoading ? <Skeleton className="h-96" /> : <Gallery items={q.data ?? []} />}
      </div>
    </section>
  );
}

function ProcessSection({ s, page, open }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const items = useCollectionOr(page, 'investment_steps', 'investment.fallback.steps');
  return (
    <section className="py-16 sm:py-24">
      <div className="container-arch">
        <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.process.eyebrow'))} title={text(c, 'title', t('investment.process.title'))} subtitle={text(c, 'subtitle', t('investment.process.subtitle'))} />
        <ol className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <Reveal as="li" key={it.id} delay={(i % 3) * 0.06} className="glass p-7">
              <p className="text-[13px] font-medium text-mist-dim">{t('investment.process.step', { n: i + 1 })}</p>
              <h3 className="h4 mt-3">{it.title}</h3>
              {it.body && <p className="mt-2 text-base leading-relaxed text-mist-dim">{it.body}</p>}
            </Reveal>
          ))}
        </ol>
        <GuideButtons open={open} label={t('investment.hero.discuss')} />
      </div>
    </section>
  );
}

function BookingSection({ s }: P) {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const c = s?.content;
  return (
    <section className="scroll-mt-20 py-16 sm:py-24" id="booking">
      <div className="container-arch grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.booking.eyebrow'))} title={text(c, 'title', t('investment.booking.title'))} subtitle={text(c, 'subtitle', t('investment.booking.subtitle'))} />
        </div>
        <div className="lg:col-span-8"><BookingCalendar url={site.contact.booking_url!} /></div>
      </div>
    </section>
  );
}

function InvestFaq({ s }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const q = useFaqs('investment');
  const faqs = q.data ?? [];
  if (!q.isLoading && faqs.length === 0) return null;
  return (
    <section className="py-16 sm:py-24" id="faq">
      <div className="container-arch grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading eyebrow={text(c, 'eyebrow', t('investment.faq.eyebrow'))} title={text(c, 'title', t('investment.faq.title'))} />
        </div>
        <Reveal className="lg:col-span-8">{q.isLoading ? <Skeleton className="h-80" /> : <FaqAccordion items={faqs} />}</Reveal>
      </div>
      <InvestorArticles />
    </section>
  );
}

/** The latest articles of the blog's investment category. */
function InvestorArticles() {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const posts = useBlog({ category: BLOG_CATEGORY[locale], per_page: 3 }).data?.data ?? [];
  if (!posts.length) return null;
  return (
    <div className="container-arch mt-20 sm:mt-28">
      <SectionHeading title={t('investment.articles.title')} />
      <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => <PostCard key={post.id} post={post} />)}
      </div>
    </div>
  );
}

function FinalCta({ s, open }: P) {
  const { t } = useTranslation('site');
  const { openGuide } = useSite();
  const actions = { guide: openGuide, contact: () => open('discuss'), meeting: () => open('meeting') };
  const path = usePath();
  const c = s?.content;
  return (
    <section className="px-3 pt-12 pb-5 sm:px-5">
      <PhotoPanel image="/media/site/aframe-house-autumn-forest.webp" className="mx-auto max-w-[1680px] py-20 sm:py-32">
        <Reveal className="container-arch">
          <h2 className="h1 max-w-4xl">{text(c, 'title', t('investment.cta.title'))}</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-mist/90">{text(c, 'body', t('investment.cta.body'))}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <CmsLink to={s?.data?.cta_primary_link} fallback="contact" actions={actions} className="btn-primary">{text(c, 'cta_primary', t('investment.cta.primary'))}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></CmsLink>
            <CmsLink to={s?.data?.cta_secondary_link} fallback="whatsapp" whatsappMessage={t('whatsapp.investmentMessage')} actions={actions} className="btn-light"><WhatsAppIcon className="h-4 w-4" />{text(c, 'cta_secondary', t('cta.whatsappUs'))}</CmsLink>
            <CmsLink to={s?.data?.cta_tertiary_link} fallback="guide" actions={actions} className="btn-light"><Download className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_tertiary', t('cta.downloadGuide'))}</CmsLink>
          </div>
          <p className="mt-8 text-base text-mist/90">
            {t('investment.cta.or')} <Link to={path('guide')} className="underline underline-offset-4 hover:text-glow">{t('investment.cta.guidePage')}</Link>
          </p>
        </Reveal>
      </PhotoPanel>
    </section>
  );
}
