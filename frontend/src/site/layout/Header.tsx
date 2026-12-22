import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ChevronDown, Menu, X, ArrowUpRight, Phone, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import clsx from 'clsx';
import { Logo } from '@/components/brand/Logo';
import type { PageKey } from '@/lib/locales';
import { usePath, useSite } from '../context';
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

export function Header() {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const path = usePath();
  const location = useLocation();
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const lastY = useRef(0);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Hide on fast downward scroll deep in the page, reveal on scroll up.
      setHidden(y > 640 && y > lastY.current + 4 && !menuOpen);
      if (y < lastY.current - 4 || y < 640) setHidden(false);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [menuOpen]);

  useEffect(() => { setMenuOpen(false); setServicesOpen(false); }, [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const services = site.navigation.services;
  const openServices = () => { window.clearTimeout(closeTimer.current); setServicesOpen(true); };
  const closeServices = () => { closeTimer.current = window.setTimeout(() => setServicesOpen(false), 160); };

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:bg-charcoal focus:px-4 focus:py-2 focus:text-ivory">{t('nav.skip')}</a>
      <header
        className={clsx(
          'fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          scrolled || menuOpen ? 'border-b border-line bg-ivory/95 backdrop-blur-md' : 'border-b border-transparent bg-transparent',
          hidden && !reduce ? '-translate-y-full' : 'translate-y-0',
        )}
      >
        <div className="container-arch flex h-[76px] items-center justify-between gap-6 lg:h-[84px]">
          <Link to={path('home')} className="shrink-0" aria-label="A-FRAME DREAM — Home">
            <Logo />
          </Link>

          <nav aria-label={t('nav.main')} className="hidden items-center gap-1 whitespace-nowrap xl:flex">
            {NAV.map((item) =>
              item.key === 'services' ? (
                <div key={item.key} className="relative flex items-center" onMouseEnter={openServices} onMouseLeave={closeServices}
                  onKeyDown={(e) => { if (e.key === 'Escape') setServicesOpen(false); }}
                  onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) closeServices(); }}>
                  <NavLink to={path('services')} className={({ isActive }) => clsx('inline-flex items-center py-2 ps-3 pe-1 text-[13px] font-medium transition-colors hover:text-taupe', isActive ? 'text-taupe' : 'text-charcoal')}>
                    {t(item.label)}
                  </NavLink>
                  {/* Separate toggle so the submenu also opens by touch and keyboard, where there is no hover. */}
                  <button type="button" className="inline-flex h-9 w-7 items-center justify-center align-middle text-charcoal hover:text-taupe"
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
                        <div className="border border-line bg-ivory p-3 shadow-[0_30px_60px_-30px_rgba(48,46,42,0.4)]">
                        <div className="grid grid-cols-2 gap-1">
                          {services.map((s) => (
                            <Link key={s.id} to={path('services', s.slug)} className="group flex gap-4 p-4 transition-colors hover:bg-sand-light/60">
                              <span className="mt-0.5 text-taupe"><ServiceIcon name={s.icon} className="h-5 w-5" /></span>
                              <span>
                                <span className="block text-[14px] font-medium text-charcoal">{s.title}</span>
                                {s.subtitle && <span className="mt-1 block text-[12px] leading-snug text-taupe line-clamp-2">{s.subtitle}</span>}
                              </span>
                            </Link>
                          ))}
                        </div>
                        <Link to={path('services')} className="mt-2 flex items-center justify-between border-t border-line px-4 pb-1 pt-4 text-[12px] font-medium tracking-[0.08em] text-taupe hover:text-charcoal">
                          {t('nav.allServices')} <ArrowUpRight className="flip-rtl h-4 w-4" aria-hidden="true" />
                        </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <NavLink key={item.key} to={path(item.key)} end={item.key === 'home'}
                  className={({ isActive }) => clsx('relative px-3 py-2 text-[13px] font-medium transition-colors hover:text-taupe', isActive ? 'text-taupe' : 'text-charcoal')}>
                  {t(item.label)}
                </NavLink>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block"><LanguageSwitcher /></div>
            <Link to={path('quote')} className="btn-outline hidden whitespace-nowrap !px-4 !py-2.5 lg:inline-flex xl:hidden min-[1440px]:inline-flex">{t('cta.requestQuote')}</Link>
            <Link to={path('investment')} className="btn-primary hidden whitespace-nowrap !px-4 !py-2.5 md:inline-flex">{t('cta.investWithUs')}</Link>
            <button type="button" className="inline-flex h-11 w-11 items-center justify-center text-charcoal xl:hidden" onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? t('nav.close') : t('nav.menu')}>
              {menuOpen ? <X className="h-6 w-6" strokeWidth={1.4} aria-hidden="true" /> : <Menu className="h-6 w-6" strokeWidth={1.4} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div id="mobile-menu" className="fixed inset-0 z-[45] overflow-y-auto bg-ivory pt-[76px] xl:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.3 }}>
            <nav aria-label={t('nav.main')} className="container-arch flex min-h-full flex-col pb-10 pt-6">
              <ul className="border-t border-line">
                {NAV.map((item, i) => (
                  <motion.li key={item.key} className="border-b border-line" initial={{ opacity: 0, y: reduce ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.04 * i }}>
                    <NavLink to={path(item.key)} end={item.key === 'home'} className={({ isActive }) => clsx('flex items-center justify-between py-4 text-2xl font-semibold tracking-tight', isActive ? 'text-taupe' : 'text-charcoal')}>
                      {t(item.label)}
                      <ArrowUpRight className="flip-rtl h-5 w-5 text-sage" aria-hidden="true" />
                    </NavLink>
                    {item.key === 'services' && services.length > 0 && (
                      <ul className="grid gap-1 pb-4 ps-1 sm:grid-cols-2">
                        {services.map((s) => (
                          <li key={s.id}><Link to={path('services', s.slug)} className="block py-1.5 text-[14px] text-charcoal-soft hover:text-charcoal">{s.title}</Link></li>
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
              <div className="mt-auto space-y-3 pt-10 text-[14px] text-charcoal-soft">
                <a href={telLink(site.contact.phone)} className="flex items-center gap-3" dir="ltr"><Phone className="h-4 w-4 text-taupe" aria-hidden="true" /> {site.contact.phone_display}</a>
                <a href={`mailto:${site.contact.email}`} className="flex items-center gap-3"><Mail className="h-4 w-4 text-taupe" aria-hidden="true" /> {site.contact.email}</a>
                <SocialLinks className="pt-4" />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
