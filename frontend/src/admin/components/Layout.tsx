import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { ChevronRight, ChevronsLeft, ChevronsRight, ExternalLink, Menu, Search, X } from 'lucide-react';
import { Logo, Symbol } from '@/components/brand/Logo';
import { api } from '@/lib/api';
import type { AdminConversation, Paginated } from '@/lib/types';
import { useAuth } from '../core/auth';
import { useT } from '../core/i18n';
import { useBadges, useMessageAlert } from '../core/badges';
import { NAV, SEGMENT_LABELS } from '../core/nav';
import { useBreadcrumbCtx } from '../core/breadcrumbs';
import { ErrorBoundary } from './ErrorBoundary';
import { Assistant } from './Assistant';
import { CommandPalette } from './CommandPalette';
import { NotificationsMenu } from './NotificationsMenu';
import { UserMenu, LanguageMenu, ThemeMenu } from './HeaderMenus';
import { Spinner } from './ui';

const SIDEBAR_KEY = 'afd.admin.sidebar';

export function useUnreadChats() {
  const { can } = useAuth();
  return useQuery({
    queryKey: ['admin', 'conversations', 'unread-count'],
    enabled: can('chat.use'),
    refetchInterval: 30_000,
    queryFn: async () => {
      const res = await api.get<(Paginated<AdminConversation> | { data: AdminConversation[] }) & { meta?: { unread_total?: number } }>('admin/conversations', { status: 'open', unread: 1, per_page: 5 });
      return res.meta?.unread_total ?? res.data.reduce((n, c) => n + (c.unread_for_staff > 0 ? 1 : 0), 0);
    },
  });
}

function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { t } = useT();
  const { can } = useAuth();
  const counts = { chat: useUnreadChats().data ?? 0, messages: 0, tickets: 0, ...useBadges().data };
  return (
    <nav aria-label={t('nav.main')} className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {NAV.map((group) => {
        const items = group.items.filter((i) => !i.ability || can(i.ability));
        if (!items.length) return null;
        return (
          <div key={group.key}>
            {group.key !== 'main' && !collapsed && (
              <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-taupe-light dark:text-ivory/35">{t(`nav.group_${group.key}`)}</p>
            )}
            {group.key !== 'main' && collapsed && <div className="mx-3 mb-2 h-px bg-line dark:bg-night-3" />}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const badge = item.badge && counts[item.badge] > 0 ? counts[item.badge] : null;
                return (
                  <li key={item.key}>
                    <NavLink
                      to={item.to} end={item.end} onClick={onNavigate} title={collapsed ? t(`nav.${item.key}`) : undefined}
                      className={({ isActive }) => clsx(
                        'group relative flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors',
                        collapsed && 'justify-center px-0',
                        isActive ? 'bg-taupe text-ivory dark:bg-sage/90 dark:text-charcoal' : 'text-charcoal-soft hover:bg-sand-light/70 hover:text-charcoal dark:text-ivory/70 dark:hover:bg-night-3 dark:hover:text-ivory',
                      )}
                    >
                      <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden />
                      {!collapsed && <span className="flex-1 truncate">{t(`nav.${item.key}`)}</span>}
                      {badge !== null && (
                        <span className={clsx('min-w-5 rounded-full bg-[#9b3d33] px-1.5 text-center text-[10.5px] font-semibold leading-5 text-white', collapsed && 'absolute -end-0.5 -top-0.5 min-w-4 px-1 leading-4')}>
                          {badge}
                        </span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function Breadcrumbs() {
  const { t } = useT();
  const { pathname } = useLocation();
  const { label } = useBreadcrumbCtx();
  const segs = pathname.replace(/^\/admin\/?/, '').split('/').filter(Boolean);
  const crumbs: Array<{ to: string; label: string }> = [{ to: '/admin', label: t('nav.overview') }];
  let acc = '/admin';
  segs.forEach((s, i) => {
    acc += `/${s}`;
    const last = i === segs.length - 1;
    const known = SEGMENT_LABELS[s];
    const text = last && label ? label : known ? t(known) : /^\d+$/.test(s) ? `#${s}` : t(`collections.groups.${s}`, { defaultValue: t(`pages.names.${s}`, { defaultValue: s }) });
    // content/ and investment/ have no index route
    if (s === 'content' || s === 'investment') {
      crumbs.push({ to: '', label: text });
      return;
    }
    crumbs.push({ to: acc, label: text });
  });
  if (!segs.length) return <span className="block truncate text-[13px] font-medium text-charcoal dark:text-ivory">{t('nav.overview')}</span>;
  return (
    <nav aria-label={t('common.breadcrumbs')} className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-[12.5px] text-taupe dark:text-ivory/55">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={i} className={clsx('min-w-0 items-center gap-1', last ? 'flex font-medium text-charcoal dark:text-ivory' : 'hidden shrink-0 sm:flex')}>
              {i > 0 && <ChevronRight className="flip-rtl hidden h-3.5 w-3.5 shrink-0 opacity-60 sm:block" aria-hidden />}
              {!last && c.to ? <Link to={c.to} className="truncate hover:text-charcoal dark:hover:text-ivory">{c.label}</Link> : <span className="truncate" aria-current={last ? 'page' : undefined}>{c.label}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const { t } = useT();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [location.pathname]);
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [collapsed]);
  useMessageAlert();
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, []);

  return (
    <div className="min-h-screen bg-ivory text-charcoal dark:bg-night dark:text-ivory">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[120] focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:shadow">{t('common.skip_to_content')}</a>

      {/* Desktop sidebar */}
      <aside className={clsx('fixed inset-y-0 start-0 z-40 hidden flex-col border-e border-line bg-white transition-[width] duration-300 lg:flex dark:border-night-3 dark:bg-night-2', collapsed ? 'w-[72px]' : 'w-64')}>
        <div className={clsx('flex h-16 items-center border-b border-line dark:border-night-3', collapsed ? 'justify-center' : 'px-5')}>
          <Link to="/admin" aria-label="A-FRAME DREAM — Admin" className="flex items-center">
            <span className="dark:hidden">{collapsed ? <Symbol className="h-7 w-auto" /> : <Logo className="h-9" />}</span>
            <span className="hidden dark:block">{collapsed ? <Symbol white className="h-7 w-auto" /> : <Logo variant="white" className="h-9" />}</span>
          </Link>
        </div>
        <Sidebar collapsed={collapsed} />
        <div className="border-t border-line p-3 dark:border-night-3">
          <button type="button" onClick={() => setCollapsed((c) => !c)} className={clsx('flex w-full items-center gap-2 rounded-md px-3 py-2 text-[12.5px] text-taupe hover:bg-sand-light/70 dark:text-ivory/55 dark:hover:bg-night-3', collapsed && 'justify-center px-0')} aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}>
            {collapsed ? <ChevronsRight className="flip-rtl h-4 w-4" /> : <><ChevronsLeft className="flip-rtl h-4 w-4" />{t('nav.collapse')}</>}
          </button>
        </div>
      </aside>

      {/* Mobile / tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t('nav.main')}>
          <div className="absolute inset-0 bg-charcoal/45" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 start-0 flex w-[82%] max-w-[300px] flex-col bg-white shadow-2xl dark:bg-night-2">
            <div className="flex h-16 items-center justify-between border-b border-line px-5 dark:border-night-3">
              <span className="dark:hidden"><Logo className="h-9" /></span><span className="hidden dark:block"><Logo variant="white" className="h-9" /></span>
              <button type="button" onClick={() => setMobileOpen(false)} className="rounded p-1.5 text-taupe hover:bg-ivory dark:hover:bg-night-3" aria-label={t('common.close')}><X className="h-5 w-5" /></button>
            </div>
            <Sidebar collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className={clsx('flex min-h-screen flex-col transition-[padding] duration-300', collapsed ? 'lg:ps-[72px]' : 'lg:ps-64')}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-1.5 border-b sm:gap-3 border-line bg-white/90 px-4 backdrop-blur sm:px-6 dark:border-night-3 dark:bg-night-2/90">
          <button type="button" onClick={() => setMobileOpen(true)} className="rounded-md p-2 text-charcoal-soft hover:bg-ivory lg:hidden dark:text-ivory/75 dark:hover:bg-night-3" aria-label={t('nav.open_menu')}>
            <Menu className="h-5 w-5" />
          </button>
          <div className="me-1.5 min-w-0 flex-1"><Breadcrumbs /></div>
          <button type="button" onClick={() => setPaletteOpen(true)}
            className="hidden h-9 items-center gap-2 rounded-md border border-line bg-ivory/70 px-3 text-[12.5px] text-taupe hover:border-taupe/50 md:flex md:w-56 lg:w-72 dark:border-night-3 dark:bg-night dark:text-ivory/50">
            <Search className="h-4 w-4" /><span className="flex-1 text-start">{t('search.placeholder')}</span>
            <kbd className="rounded border border-line px-1.5 text-[10.5px] dark:border-night-3">⌘K</kbd>
          </button>
          <button type="button" onClick={() => setPaletteOpen(true)} className="rounded-md p-2 text-charcoal-soft hover:bg-ivory md:hidden dark:text-ivory/75 dark:hover:bg-night-3" aria-label={t('search.placeholder')}><Search className="h-5 w-5" /></button>
          <a href="/" target="_blank" rel="noopener" className="hidden rounded-md p-2 text-charcoal-soft hover:bg-ivory xl:inline-flex dark:text-ivory/75 dark:hover:bg-night-3" title={t('nav.view_site')} aria-label={t('nav.view_site')}><ExternalLink className="h-[18px] w-[18px]" /></a>
          <div className="hidden items-center gap-3 sm:flex"><LanguageMenu /><ThemeMenu /></div>
          <Assistant />
          <NotificationsMenu />
          <UserMenu />
        </header>
        <main id="admin-main" className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <ErrorBoundary resetKey={location.pathname} fallbackTitle={t('errors.crash_title')} fallbackText={t('errors.crash_text')} retryLabel={t('common.retry')}>
            <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>{children}</Suspense>
          </ErrorBoundary>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
