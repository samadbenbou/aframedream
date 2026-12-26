import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ChevronDown, Menu, X, ArrowUpRight, Phone, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import clsx from 'clsx';
import { Logo } from '@/components/brand/Logo';
import type { PageKey } from '@/lib/locales';
import { usePath, useSite } from '../context';
import { Notice } from './Notice';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ServiceIcon } from '../components/ServiceIcon';
import { SocialLinks } from './SocialLinks';
import { telLink } from '../utils';

const NAV: Array<{ key: PageKey; label: string }> = [
  { key: 'home', label: 'nav.home' },
  { key: 'about', label: 'nav.about' },
  { key: 'services', label: 'nav.services' },
  { key: 'projects', label: 'nav.projects' },
  { key: 'investment', label: 'nav.investment' },
  { key: 'blog', label: 'nav.blog' },
  { key: 'contact', label: 'nav.contact' },
];

/** Both offers stay visible at every width: the short label is used on phones and where the full menu needs the room. */
function HeaderButton({ to, className, label, short }: { to: string; className: string; label: string; short: string }) {
  return (
    <Link to={to} aria-label={label} className={clsx(className, 'min-h-10 whitespace-nowrap px-3 py-1.5 text-[13px] sm:px-4 md:px-5 md:py-2 md:text-[15px] xl:px-4 min-[90rem]:px-5')}>
      <span className="md:hidden xl:inline min-[90rem]:hidden">{short}</span>
      <span className="hidden md:inline xl:hidden min-[90rem]:inline">{label}</span>
    </Link>
  );
}

export function Header() {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const path = usePath();
  const location = useLocation();
  const reduce = useReducedMotion();
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);

  // Hide while the page scrolls down, show again as soon as it scrolls up. Distance is counted from the last change
  // of direction, so a slow scroll works like a fast one and a trembling finger changes nothing.
  useEffect(() => {
    // Phones let the page bounce past its ends: that is not a scroll.
    const position = () => Math.min(Math.max(window.scrollY, 0), document.documentElement.scrollHeight - window.innerHeight);
    let last = position();
    let turn = last;
    let down = false;
    const onScroll = () => {
      const y = position();
      if (y !== last && y > last !== down) { down = y > last; turn = last; }
      last = y;
      if (y < 80 || menuOpen || servicesOpen) setHidden(false);
      else if (Math.abs(y - turn) > 12) setHidden(down);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [menuOpen, servicesOpen]);

  useEffect(() => { setMenuOpen(false); setServicesOpen(false); setHidden(false); }, [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const services = site.navigation.services;
  const openServices = () => { window.clearTimeout(closeTimer.current); setServicesOpen(true); };
  const closeServices = () => { closeTimer.current = window.setTimeout(() => setServicesOpen(false), 160); };

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:bg-glow focus:px-4 focus:py-2 focus:text-ink">{t('nav.skip')}</a>
      <header
        onFocus={() => setHidden(false)}
        className={clsx(
          'fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-300 ease-out motion-reduce:transition-none sm:px-5',
          hidden ? '-translate-y-[110%]' : 'translate-y-0',
        )}
      >
        {site.notice && !menuOpen && <Notice notice={site.notice} />}
        <div className="relative mx-auto flex h-[68px] max-w-[1400px] items-center justify-between gap-3 ps-4 pe-2 sm:gap-6 sm:ps-6 sm:pe-3">
          {/* The frosted layer is a sibling of the menu, not its parent: a blur nested in a blur would not see the page. */}
          <span className={clsx('absolute inset-0 -z-10 rounded-full', menuOpen ? 'border border-white/18' : 'glass-blur')} aria-hidden="true" />
          <Link to={path('home')} className="shrink-0" aria-label="A-FRAME DREAM — Home">
            <Logo variant="white" className="h-7 min-[25rem]:h-8 sm:h-9 lg:h-10" />
          </Link>

          <nav aria-label={t('nav.main')} className="hidden items-center gap-1 whitespace-nowrap xl:flex">
            {NAV.map((item) =>
              item.key === 'services' ? (
                <div key={item.key} className="relative flex items-center" onMouseEnter={openServices} onMouseLeave={closeServices}
                  onKeyDown={(e) => { if (e.key === 'Escape') setServicesOpen(false); }}
                  onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) closeServices(); }}>
                  <NavLink to={path('services')} className={({ isActive }) => clsx('inline-flex items-center py-2 ps-3 pe-1 text-[15px] font-medium transition-colors hover:text-glow', isActive ? 'text-glow' : 'text-mist')}>
                    {t(item.label)}
                  </NavLink>
                  {/* Separate toggle so the submenu also opens by touch and keyboard, where there is no hover. */}
                  <button type="button" className="inline-flex h-9 w-7 items-center justify-center align-middle text-mist hover:text-glow"
                    onPointerDown={(e) => { if (e.pointerType === 'mouse') e.preventDefault(); }}
                    onClick={(e) => { if (e.detail === 0 || !window.matchMedia('(hover: hover)').matches) setServicesOpen((o) => !o); else openServices(); }}
                    aria-label={t('nav.toggleServices')} aria-expanded={servicesOpen} aria-controls="services-menu">
                    <ChevronDown className={clsx('h-3.5 w-3.5 transition-transform', servicesOpen && 'rotate-180')} aria-hidden="true" />
                  </button>
                  <AnimatePresence>
                    {servicesOpen && services.length > 0 && (
                      <motion.div id="services-menu"
                        initial={{ opacity: 0, y: reduce ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : 6 }} transition={{ duration: 0.2 }}
                        className="absolute start-1/2 top-full z-50 w-[680px] -translate-x-1/2 pt-3 rtl:translate-x-1/2"
                      >
                        {/* The padding above keeps the pointer inside the menu on its way down from the link. */}
                        <div className="rounded-3xl border border-white/18 bg-ink-2/85 p-3 shadow-2xl backdrop-blur-2xl">
                        <div className="grid grid-cols-2 gap-1">
                          {services.map((s) => (
                            <Link key={s.id} to={path('services', s.slug)} className="group flex gap-4 rounded-2xl p-4 whitespace-normal transition-colors hover:bg-white/10">
                              <span className="mt-0.5 text-mist-dim"><ServiceIcon name={s.icon} className="h-5 w-5" /></span>
                              <span>
                                <span className="block text-base font-medium text-mist">{s.title}</span>
                                {s.subtitle && <span className="mt-1 block text-[13px] leading-snug text-mist-dim line-clamp-2">{s.subtitle}</span>}
                              </span>
                            </Link>
                          ))}
                        </div>
                        <Link to={path('services')} className="mt-2 flex items-center justify-between border-t border-white/12 px-4 pb-1 pt-4 text-[13px] font-medium text-mist-dim hover:text-mist">
                          {t('nav.allServices')} <ArrowUpRight className="flip-rtl h-4 w-4" aria-hidden="true" />
                        </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <NavLink key={item.key} to={path(item.key)} end={item.key === 'home'}
                  className={({ isActive }) => clsx('relative px-3 py-2 text-[15px] font-medium transition-colors hover:text-glow', isActive ? 'text-glow' : 'text-mist')}>
                  {t(item.label)}
                </NavLink>
              ),
            )}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:block"><LanguageSwitcher /></div>
            <HeaderButton to={path('quote')} className="btn-outline" label={t('cta.requestQuote')} short={t('cta.quoteShort')} />
            <HeaderButton to={path('investment')} className="btn-primary" label={t('cta.investWithUs')} short={t('cta.investShort')} />
            <button type="button" className="inline-flex h-11 w-11 items-center justify-center text-mist xl:hidden" onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? t('nav.close') : t('nav.menu')}>
              {menuOpen ? <X className="h-6 w-6" strokeWidth={1.4} aria-hidden="true" /> : <Menu className="h-6 w-6" strokeWidth={1.4} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div id="mobile-menu" className="fixed inset-0 z-[45] overflow-y-auto bg-ink/80 backdrop-blur-2xl pt-[88px] xl:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.3 }}>
            <nav aria-label={t('nav.main')} className="container-arch flex min-h-full flex-col pb-10 pt-6">
              <ul className="border-t border-white/12">
                {NAV.map((item, i) => (
                  <motion.li key={item.key} className="border-b border-white/12" initial={{ opacity: 0, y: reduce ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.04 * i }}>
                    <NavLink to={path(item.key)} end={item.key === 'home'} className={({ isActive }) => clsx('flex items-center justify-between py-4 text-2xl font-medium tracking-tight', isActive ? 'text-glow' : 'text-mist')}>
                      {t(item.label)}
                      <ArrowUpRight className="flip-rtl h-5 w-5 text-glow" aria-hidden="true" />
                    </NavLink>
                    {item.key === 'services' && services.length > 0 && (
                      <ul className="grid gap-1 pb-4 ps-1 sm:grid-cols-2">
                        {services.map((s) => (
                          <li key={s.id}><Link to={path('services', s.slug)} className="block py-1.5 text-base text-mist-dim hover:text-mist">{s.title}</Link></li>
                        ))}
                      </ul>
                    )}
                  </motion.li>
                ))}
              </ul>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <Link to={path('quote')} className="btn-outline">{t('cta.requestQuote')}</Link>
                <Link to={path('investment')} className="btn-primary">{t('cta.investWithUs')}</Link>
              </div>
              <div className="mt-10"><LanguageSwitcher variant="inline" /></div>
              <div className="mt-auto space-y-3 pt-10 text-base text-mist-dim">
                <a href={telLink(site.contact.phone)} className="flex items-center gap-3" dir="ltr"><Phone className="h-4 w-4 text-mist-dim" aria-hidden="true" /> {site.contact.phone_display}</a>
                <a href={`mailto:${site.contact.email}`} className="flex items-center gap-3"><Mail className="h-4 w-4 text-mist-dim" aria-hidden="true" /> {site.contact.email}</a>
                <SocialLinks className="pt-4" />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
