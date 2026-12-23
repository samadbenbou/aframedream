import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CalendarDays, Download, ExternalLink, Info, MapPin, MessageSquareText } from 'lucide-react';
import type { CollectionItem, MarketIndicatorData, MarketSeriesData, PageData, Section } from '@/lib/types';
import { LOCALE_META } from '@/lib/locales';
import { usePage, useFaqs, useGallery } from '../api';
import { usePath, useSite } from '../context';
import { useMediaQuery } from '../hooks';
import { text, imageUrl, whatsappLink } from '../utils';
import { Seo } from '../components/Seo';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Prose } from '../components/Prose';
import { Img } from '../components/Img';
import { ServiceIcon } from '../components/ServiceIcon';
import { FaqAccordion } from '../components/FaqAccordion';
import { Gallery } from '../components/Gallery';
import { Modal } from '../components/Modal';
import { LeadForm } from '../forms/LeadForm';
import { BookingLink } from '../components/BookingLink';
import { BookingCalendar } from '../investment/BookingCalendar';
import { WhatsAppIcon } from '@/components/icons/Social';
import { Skeleton } from '@/components/ui/Skeleton';
import { HeroPoster } from '../three/HeroPoster';
import { CabinTour } from '../investment/tour/CabinTour';
import { RouteMap } from '../investment/RouteMap';
import { KpiCard } from '../investment/KpiCard';
import { SeriesChart } from '../investment/Charts';
import { fallbackIndicators, fallbackSeries } from '../investment/marketData';

type FallbackItem = { title: string; text: string; icon?: string };
const DEFAULT_ORDER = ['hero', 'who', 'overview', 'tour', 'location', 'market', 'disclaimer', 'features', 'gallery', 'process', 'booking', 'faq', 'cta'];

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

type Modals = 'discuss' | 'meeting' | null;
type P = { s?: Section; page?: PageData; index: string; open: (m: Modals) => void };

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
    const cms = page?.order?.filter((k) => DEFAULT_ORDER.includes(k)) ?? [];
    // Keep the narrative complete: sections absent from the CMS still render with their fallback copy.
    return cms.length ? [...cms, ...DEFAULT_ORDER.filter((k) => !cms.includes(k))] : DEFAULT_ORDER;
  }, [page]);

  const render: Record<string, (p: P) => ReactNode> = {
    hero: InvestHero, who: WhoSection, overview: OverviewSection, tour: TourSection, location: LocationSection, market: MarketSection,
    disclaimer: Disclaimer, features: FeaturesSection, gallery: InvestGallery, process: ProcessSection, booking: BookingSection, faq: InvestFaq, cta: FinalCta,
  };
  let n = 0;

  return (
    <>
      <Seo title={page?.seo?.title || text(hero, 'seo_title', t('investment.seoTitle'))}
        description={page?.seo?.description || text(hero, 'seo_description', t('investment.seoDescription'))} image={page?.seo?.image} />
      {order.map((key) => {
        const C = render[key];
        if (key === 'booking' && !site.contact.booking_url) return null;
        const numbered = !['hero', 'disclaimer', 'cta'].includes(key);
        const index = numbered ? String(++n).padStart(2, '0') : '';
        return <C key={key} s={page?.sections?.[key]} page={page} index={index} open={open} />;
      })}
      {(['discuss', 'meeting'] as const).map((m) => (
        <Modal key={m} open={modal === m} onClose={() => setModal(null)} title={t(`investment.modals.${m}Title`)} size="lg">
          <div className="p-6 pt-14 sm:p-10">
            <p className="eyebrow">{t('nav.investment')}</p>
            <h2 className="mt-3 text-2xl font-semibold text-charcoal sm:text-3xl">{t(`investment.modals.${m}Title`)}</h2>
            <p className="mb-8 mt-3 max-w-xl text-[14px] leading-relaxed text-charcoal-soft">{t(`investment.modals.${m}Intro`)}</p>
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
  const { locale, openGuide } = useSite();
  const c = s?.content;
  const image = imageUrl(s?.data?.image);
  const dir = LOCALE_META[locale].dir;
  const wide = useMediaQuery('(min-width: 640px)');
  const visual = image
    ? <img src={image} alt="" className="h-full w-full object-cover" />
    : <HeroPoster layout={wide ? dir : 'portrait'} />;
  return (
    <section className="relative isolate overflow-hidden bg-[#ECE7DE] pt-32 sm:flex sm:min-h-[92svh] sm:items-center sm:pb-24 sm:pt-36">
      {wide && (
        <div className="absolute inset-0 -z-10">
          {visual}
          {image && <div className="absolute inset-0 bg-linear-to-r from-ivory via-ivory/80 to-transparent rtl:bg-linear-to-l" />}
        </div>
      )}
      <div className="container-arch w-full">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">{text(c, 'eyebrow', t('investment.hero.eyebrow'))}</p>
          <h1 className="mt-6 text-[2.4rem] font-semibold leading-[1.05] tracking-tight text-charcoal sm:text-6xl lg:text-7xl">{text(c, 'title', t('investment.hero.title'))}</h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-charcoal-soft sm:text-lg">{text(c, 'subtitle', t('investment.hero.subtitle'))}</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button type="button" onClick={openGuide} className="btn-dark"><Download className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_primary', t('cta.downloadGuide'))}</button>
            <button type="button" onClick={() => open('discuss')} className="btn-outline bg-ivory/60"><MessageSquareText className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_secondary', t('investment.hero.discuss'))}</button>
            <button type="button" onClick={() => open('meeting')} className="btn-outline bg-ivory/60"><CalendarDays className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_tertiary', t('investment.hero.meeting'))}</button>
          </div>
          <p className="mt-10 inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.18em] text-taupe">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{t('investment.hero.location')}
          </p>
        </Reveal>
      </div>
      {!wide && <div className="mt-8 aspect-[4/3] w-full overflow-hidden">{visual}</div>}
    </section>
  );
}

function WhoSection({ s, page, index }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const team = page?.collections?.team_members ?? [];
  return (
    <section className="bg-ivory py-24 sm:py-32">
      <div className="container-arch grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('investment.who.eyebrow'))} title={text(c, 'title', t('investment.who.title'))} className="mb-0" />
        </div>
        <Reveal className="lg:col-span-6 lg:col-start-7" delay={0.06}>
          <Prose source={text(c, 'body', t('investment.who.body'))} size="lg" />
        </Reveal>
      </div>
      {team.length > 0 && (
        <div className="container-arch mt-20">
          <p className="eyebrow mb-8">{t('about.teamTitle')}</p>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((m, i) => (
              <Reveal key={m.id} delay={(i % 4) * 0.05}>
                <Img src={m.data?.photo} alt={m.title ?? ''} variant="interior" className="aspect-[4/5] w-full" />
                <p className="mt-4 font-semibold text-charcoal">{m.title}</p>
                {m.data?.role && <p className="text-[13px] text-taupe">{m.data.role}</p>}
              </Reveal>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function OverviewSection({ s, page, index }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const items = useCollectionOr(page, 'project_highlights', 'investment.fallback.highlights');
  return (
    <section className="border-t border-line bg-ivory py-24 sm:py-32">
      <div className="container-arch">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('investment.overview.eyebrow'))} title={text(c, 'title', t('investment.overview.title'))} className="mb-0" />
          </div>
          <Reveal className="lg:col-span-6 lg:col-start-7" delay={0.06}><Prose source={text(c, 'body', t('investment.overview.body'))} /></Reveal>
        </div>
        {items.length > 0 && (
          <div className="mt-16 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {items.map((it, i) => (
              <Reveal key={it.id} delay={(i % 4) * 0.04} className="bg-ivory p-7">
                <ServiceIcon name={it.data?.icon} className="h-6 w-6 text-taupe" />
                <h3 className="mt-6 text-[15px] font-semibold text-charcoal">{it.title}</h3>
                {it.body && <p className="mt-2 text-[13px] leading-relaxed text-charcoal-soft">{it.body}</p>}
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function TourSection({ s, index }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  return (
    <section className="scroll-mt-20 border-t border-line bg-ivory py-24 sm:py-32" id="tour">
      <div className="container-arch">
        <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('investment.tour.eyebrow'))} title={text(c, 'title', t('investment.tour.title'))} subtitle={text(c, 'subtitle', t('investment.tour.subtitle'))} />
        <CabinTour />
      </div>
    </section>
  );
}

function LocationSection({ s, page, index }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const items = useCollectionOr(page, 'location_highlights', 'investment.fallback.location');
  const query = typeof s?.data?.map_query === 'string' ? s.data.map_query : 'RN8 Marrakech Essaouira, Morocco';
  return (
    <section className="bg-sand-light/50 py-24 sm:py-32" id="location">
      <div className="container-arch grid items-start gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('investment.location.eyebrow'))} title={text(c, 'title', t('investment.location.title'))} />
          <Prose source={text(c, 'body', t('investment.location.body'))} />
          {items.length > 0 && (
            <ul className="mt-10 border-t border-line">
              {items.map((it) => (
                <li key={it.id} className="flex gap-4 border-b border-line py-5">
                  <ServiceIcon name={it.data?.icon ?? 'map-pin'} className="mt-0.5 h-5 w-5 shrink-0 text-taupe" />
                  <div>
                    <p className="text-[15px] font-semibold text-charcoal">{it.title}</p>
                    {it.body && <p className="mt-1 text-[13px] leading-relaxed text-charcoal-soft">{it.body}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Reveal className="lg:sticky lg:top-28 lg:col-span-7" delay={0.08}>
          <RouteMap label={text(c, 'map_label', t('investment.map.title'))} />
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-taupe underline decoration-line underline-offset-4 hover:text-charcoal">
            {t('investment.map.openMaps')}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function MarketSection({ s, page, index }: P) {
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
    <section className="bg-ivory py-24 sm:py-32" id="market">
      <div className="container-arch">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('investment.market.eyebrow'))} title={text(c, 'title', t('investment.market.title'))} className="mb-0" />
          </div>
          <Reveal className="lg:col-span-5 lg:col-start-8" delay={0.06}>
            <p className="text-[15px] leading-relaxed text-charcoal-soft">{text(c, 'body', t('investment.market.body'))}</p>
          </Reveal>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((it, i) => <Reveal key={it.id} delay={(i % 3) * 0.05}><KpiCard item={it} scope={scopeLabel(it.data.scope)} /></Reveal>)}
        </div>

        {series.length > 0 && (
          <div className="mt-16 grid gap-6 lg:grid-cols-2">
            {series.map((sr) => (
              <Reveal key={sr.id}><SeriesChart title={sr.title ?? ''} series={sr.data} /></Reveal>
            ))}
          </div>
        )}

        <p className="mt-10 flex max-w-4xl gap-3 text-[12px] leading-relaxed text-charcoal-soft">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-taupe" aria-hidden="true" />
          {text(c, 'note', t('investment.market.note'))}
        </p>
      </div>
    </section>
  );
}

function Disclaimer({ s }: P) {
  const { t } = useTranslation('site');
  return (
    <section className="bg-ivory py-12 sm:py-16">
      <div className="container-arch">
        <div className="flex gap-4 border border-line border-s-4 border-s-taupe bg-sand-light/40 p-6 sm:p-8">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-taupe" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-charcoal">{t('investment.disclaimerTitle')}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-charcoal-soft">{text(s?.content, 'body', t('investment.disclaimer'))}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturesSection({ s, page, index }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const items = useCollectionOr(page, 'investment_features', 'investment.fallback.features');
  return (
    <section className="bg-charcoal py-24 text-ivory sm:py-32">
      <div className="container-arch">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-sage"><span className="me-3 text-ivory/40">{index}</span>{text(c, 'eyebrow', t('investment.features.eyebrow'))}</p>
            <h2 className="mt-6 text-3xl font-semibold leading-tight sm:text-5xl">{text(c, 'title', t('investment.features.title'))}</h2>
          </div>
          <p className="self-end text-[15px] leading-relaxed text-ivory/70 lg:col-span-5 lg:col-start-8">{text(c, 'subtitle', t('investment.features.subtitle'))}</p>
        </div>
        <div className="mt-16 grid gap-px bg-ivory/10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <Reveal key={it.id} delay={(i % 3) * 0.05} className="bg-charcoal p-8 sm:p-10">
              <div className="flex items-center justify-between">
                <ServiceIcon name={it.data?.icon} className="h-6 w-6 text-sage" />
                <span className="text-[11px] tracking-[0.2em] text-ivory/40">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="mt-8 text-lg font-semibold">{it.title}</h3>
              {it.body && <p className="mt-3 text-[14px] leading-relaxed text-ivory/70">{it.body}</p>}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function InvestGallery({ s, index }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const q = useGallery('investment');
  return (
    <section className="bg-ivory py-24 sm:py-32" id="gallery">
      <div className="container-arch">
        <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('investment.gallery.eyebrow'))} title={text(c, 'title', t('investment.gallery.title'))} subtitle={text(c, 'subtitle', t('investment.gallery.subtitle'))} />
        {q.isLoading ? <Skeleton className="h-96" /> : <Gallery items={q.data ?? []} />}
      </div>
    </section>
  );
}

function ProcessSection({ s, page, index }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const items = useCollectionOr(page, 'investment_steps', 'investment.fallback.steps');
  return (
    <section className="border-t border-line bg-sand-light/40 py-24 sm:py-32">
      <div className="container-arch">
        <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('investment.process.eyebrow'))} title={text(c, 'title', t('investment.process.title'))} subtitle={text(c, 'subtitle', t('investment.process.subtitle'))} />
        <ol className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <Reveal as="li" key={it.id} delay={(i % 3) * 0.06} className="relative border-t border-charcoal/20 pt-6">
              <span className="absolute -top-px start-0 h-px w-12 bg-charcoal" aria-hidden="true" />
              <p className="text-[12px] font-semibold tracking-[0.2em] text-taupe">{t('investment.process.step', { n: i + 1 })}</p>
              <h3 className="mt-3 text-lg font-semibold text-charcoal">{it.title}</h3>
              {it.body && <p className="mt-2 text-[14px] leading-relaxed text-charcoal-soft">{it.body}</p>}
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function BookingSection({ s, index }: P) {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const c = s?.content;
  return (
    <section className="scroll-mt-20 border-t border-line bg-ivory py-24 sm:py-32" id="booking">
      <div className="container-arch grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('investment.booking.eyebrow'))} title={text(c, 'title', t('investment.booking.title'))} subtitle={text(c, 'subtitle', t('investment.booking.subtitle'))} />
        </div>
        <div className="lg:col-span-8"><BookingCalendar url={site.contact.booking_url!} /></div>
      </div>
    </section>
  );
}

function InvestFaq({ s, index }: P) {
  const { t } = useTranslation('site');
  const c = s?.content;
  const q = useFaqs('investment');
  const faqs = q.data ?? [];
  if (!q.isLoading && faqs.length === 0) return null;
  return (
    <section className="bg-ivory py-24 sm:py-32" id="faq">
      <div className="container-arch grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading index={index} eyebrow={text(c, 'eyebrow', t('investment.faq.eyebrow'))} title={text(c, 'title', t('investment.faq.title'))} />
        </div>
        <Reveal className="lg:col-span-8">{q.isLoading ? <Skeleton className="h-80" /> : <FaqAccordion items={faqs} />}</Reveal>
      </div>
    </section>
  );
}

function FinalCta({ s, open }: P) {
  const { t } = useTranslation('site');
  const { site, openGuide } = useSite();
  const path = usePath();
  const c = s?.content;
  return (
    <section className="relative overflow-hidden bg-taupe py-24 text-ivory sm:py-32">
      <svg className="pointer-events-none absolute -bottom-10 end-0 h-[120%] w-auto opacity-[0.08]" viewBox="0 0 400 400" aria-hidden="true">
        <path d="M200 20 L380 380 H20 Z M200 20 V380 M110 200 H290 M60 300 H340" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <div className="container-arch relative">
        <Reveal className="max-w-3xl">
          <h2 className="text-3xl font-semibold leading-tight sm:text-5xl">{text(c, 'title', t('investment.cta.title'))}</h2>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-ivory/80 sm:text-base">{text(c, 'body', t('investment.cta.body'))}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <button type="button" onClick={() => open('discuss')} className="btn bg-ivory text-charcoal hover:bg-charcoal hover:text-ivory">{text(c, 'cta_primary', t('investment.cta.primary'))}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></button>
            <a href={whatsappLink(site.contact.whatsapp, t('whatsapp.investmentMessage'))} target="_blank" rel="noopener noreferrer" className="btn-light"><WhatsAppIcon className="h-4 w-4" />{text(c, 'cta_secondary', t('cta.whatsappUs'))}</a>
            <button type="button" onClick={openGuide} className="btn-light"><Download className="h-4 w-4" aria-hidden="true" />{text(c, 'cta_tertiary', t('cta.downloadGuide'))}</button>
          </div>
          <p className="mt-8 text-[13px] text-ivory/70">
            {t('investment.cta.or')} <Link to={path('guide')} className="underline underline-offset-4 hover:text-ivory">{t('investment.cta.guidePage')}</Link>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
