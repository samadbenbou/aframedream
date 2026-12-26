import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Route, Routes, useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { applyDocumentLocale, isLocale, PAGE_SEGMENTS, persistLocale, type Locale } from '@/lib/locales';
import { setLanguage } from '@/lib/i18n';
import type { Alternates } from '@/lib/types';
import { PageLoader } from '@/components/ui/PageLoader';
import { SiteProvider, type SiteContextValue } from './context';
import { fallbackSite } from './fallback';
import { useSiteQuery } from './api';
import { getCode, getUtm } from './utils';
import { Header } from './layout/Header';
import { Footer } from './layout/Footer';
import { FloatingActions } from './layout/FloatingActions';
import { ChatWidget } from './chat/ChatWidget';
import { CookieBanner } from './layout/CookieBanner';
import { GuideModal } from './investment/GuideModal';

const HomePage = lazy(() => import('./pages/HomePage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const ServicePage = lazy(() => import('./pages/ServicePage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectPage = lazy(() => import('./pages/ProjectPage'));
const InvestmentPage = lazy(() => import('./pages/InvestmentPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const PostPage = lazy(() => import('./pages/PostPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const QuotePage = lazy(() => import('./pages/QuotePage'));
const GuidePage = lazy(() => import('./pages/GuidePage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const SupportPage = lazy(() => import('./pages/SupportPage'));
const TicketPage = lazy(() => import('./pages/TicketPage'));
const SignaturePage = lazy(() => import('./pages/SignaturePage'));
const CardPage = lazy(() => import('./pages/CardPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const AppointmentPage = lazy(() => import('./pages/AppointmentPage'));
const MeetingModal = lazy(() => import('./components/MeetingModal'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function SiteApp() {
  const params = useParams();
  const { pathname, hash } = useLocation();
  const locale = (isLocale(params.locale) ? params.locale : 'fr') as Locale;
  const { i18n } = useTranslation('site');
  const [ready, setReady] = useState(false);
  const [alternates, setAlternates] = useState<Alternates | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [meeting, setMeeting] = useState<'never' | 'open' | 'closed'>('never');
  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useLayoutEffect(() => {
    applyDocumentLocale(locale);
    persistLocale(locale);
  }, [locale]);

  // The dashboard shares the page shell, so the website look is switched on only while the website is shown.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const previous = theme?.content;
    root.classList.add('site');
    if (theme) theme.content = '#0b1614';
    return () => {
      root.classList.remove('site');
      if (theme && previous) theme.content = previous;
    };
  }, []);

  // Kept for the forms: the visitor may browse a while before writing to us.
  useEffect(() => { getUtm(); getCode(); }, []);

  useEffect(() => {
    let alive = true;
    setLanguage('site', locale).then(() => alive && setReady(true));
    return () => { alive = false; };
  }, [locale]);

  const siteQ = useSiteQuery(locale);
  const site = siteQ.data ?? fallbackSite(locale);

  const openGuide = useCallback(() => setGuideOpen(true), []);
  const openChat = useCallback(() => setChatOpen(true), []);
  const openMeeting = useCallback(() => setMeeting('open'), []);
  const closeMeeting = useCallback(() => setMeeting('closed'), []);
  // The dialog leads to the page of the new appointment.
  useEffect(() => closeMeeting(), [pathname, closeMeeting]);
  // Links made when booking was a section of the investment page.
  useEffect(() => { if (hash === '#booking') openMeeting(); }, [hash, openMeeting]);
  const ctx: SiteContextValue = useMemo(
    () => ({ locale, site, siteReady: !!siteQ.data, alternates, setAlternates, openGuide, openChat, openMeeting }),
    [locale, site, siteQ.data, alternates, openGuide, openChat, openMeeting],
  );

  if (!ready && !i18n.hasResourceBundle(locale, 'site')) return <PageLoader dark />;

  const seg = (k: keyof typeof PAGE_SEGMENTS) => PAGE_SEGMENTS[k][locale];
  const onCard = pathname.split('/')[2] === seg('card');

  return (
    <SiteProvider value={ctx}>
      <ScrollToTop />
      {/* One pre-blurred photo behind every page; it is what shows through the glass cards. */}
      <div className="fixed inset-0 -z-10 bg-ink" aria-hidden="true">
        <img src="/media/site/backdrop.webp" alt="" className="h-full w-full object-cover opacity-45" />
      </div>
      <div className="flex min-h-svh flex-col">
        <Header />
        <main id="main" className="flex-1" tabIndex={-1}>
          <Suspense fallback={<PageLoader dark />}>
            <Routes>
              <Route index element={<HomePage />} />
              <Route path={seg('about')} element={<AboutPage />} />
              <Route path={seg('services')} element={<ServicesPage />} />
              <Route path={`${seg('services')}/:slug`} element={<ServicePage />} />
              <Route path={seg('projects')} element={<ProjectsPage />} />
              <Route path={`${seg('projects')}/:slug`} element={<ProjectPage />} />
              <Route path={seg('investment')} element={<InvestmentPage />} />
              <Route path={seg('blog')} element={<BlogPage />} />
              <Route path={`${seg('blog')}/:slug`} element={<PostPage />} />
              <Route path={seg('contact')} element={<ContactPage />} />
              <Route path={seg('quote')} element={<QuotePage />} />
              <Route path={seg('guide')} element={<GuidePage />} />
              <Route path={seg('privacy')} element={<PrivacyPage />} />
              <Route path={seg('support')} element={<SupportPage />} />
              <Route path={`${seg('support')}/:slug`} element={<TicketPage />} />
              <Route path={seg('booking')} element={<BookingPage />} />
              <Route path={`${seg('booking')}/:slug`} element={<AppointmentPage />} />
              <Route path={`${seg('signature')}/:slug`} element={<SignaturePage />} />
              <Route path={`${seg('card')}/:slug`} element={<CardPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
      {/* A business card has its own phone and WhatsApp buttons. */}
      {!onCard && <FloatingActions chatOpen={chatOpen} unread={unread} />}
      <ChatWidget open={chatOpen} onClose={() => setChatOpen(false)} onUnread={setUnread} />
      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      {/* Loaded on first use, then kept so that it can fade out. */}
      {meeting !== 'never' && <Suspense fallback={null}><MeetingModal open={meeting === 'open'} onClose={closeMeeting} /></Suspense>}
      <CookieBanner />
    </SiteProvider>
  );
}
