import { useNavigate } from 'react-router';
import { Globe, LogOut, Monitor, Moon, Sun, UserRound } from 'lucide-react';
import { api } from '@/lib/api';
import { LOCALES, LOCALE_META, type Locale } from '@/lib/locales';
import { useAuth } from '../core/auth';
import { useT, useEnumLabel } from '../core/i18n';
import { useAdminLocale } from '../core/locale';
import { useTheme, type ThemePref } from '../core/theme';
import { Dropdown, MenuItem } from './Dropdown';

const iconBtn = 'inline-flex h-9 w-9 items-center justify-center rounded-md text-charcoal-soft hover:bg-ivory dark:text-ivory/75 dark:hover:bg-night-3';

/** Switch the admin language and remember it on the account. */
function useChooseLocale() {
  const { locale, setLocale } = useAdminLocale();
  const { user, setUser } = useAuth();
  const choose = (l: Locale) => {
    setLocale(l);
    if (user && user.locale !== l) api.put<{ data: typeof user }>('auth/me', { locale: l }).then((r) => r?.data && setUser(r.data)).catch(() => undefined);
  };
  return { locale, choose };
}

/** Switch the admin theme and remember it on the account. */
function useChooseTheme() {
  const { theme, resolved, setTheme } = useTheme();
  const { user, setUser } = useAuth();
  const choose = (v: ThemePref) => {
    setTheme(v);
    if (user && user.theme !== v) api.put<{ data: typeof user }>('auth/me', { theme: v }).then((r) => r?.data && setUser(r.data)).catch(() => undefined);
  };
  return { theme, resolved, choose };
}

const THEME_OPTS: Array<{ v: ThemePref; icon: typeof Sun }> = [{ v: 'light', icon: Sun }, { v: 'dark', icon: Moon }, { v: 'system', icon: Monitor }];

export function LanguageMenu() {
  const { t } = useT();
  const { locale, choose } = useChooseLocale();
  return (
    <Dropdown label={t('header.language')} width="w-44" trigger={({ toggle, open }) => (
      <button type="button" onClick={toggle} className={`${iconBtn} w-auto gap-1 px-2`} aria-haspopup="menu" aria-expanded={open} aria-label={t('header.language')}>
        <Globe className="h-[18px] w-[18px]" /><span className="text-[11.5px] font-semibold">{LOCALE_META[locale].short}</span>
      </button>
    )}>
      {(close) => LOCALES.map((l) => (
        <MenuItem key={l} active={l === locale} onClick={() => { choose(l); close(); }}><span lang={l}>{LOCALE_META[l].label}</span></MenuItem>
      ))}
    </Dropdown>
  );
}

export function ThemeMenu() {
  const { t } = useT();
  const { theme, resolved, choose } = useChooseTheme();
  return (
    <Dropdown label={t('header.theme')} width="w-44" trigger={({ toggle, open }) => (
      <button type="button" onClick={toggle} className={iconBtn} aria-haspopup="menu" aria-expanded={open} aria-label={t('header.theme')}>
        {resolved === 'dark' ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
      </button>
    )}>
      {(close) => THEME_OPTS.map(({ v, icon: Icon }) => (
        <MenuItem key={v} active={theme === v} icon={<Icon className="h-4 w-4" />} onClick={() => { choose(v); close(); }}>{t(`header.themes.${v}`)}</MenuItem>
      ))}
    </Dropdown>
  );
}

export function UserMenu() {
  const { t } = useT();
  const enumLabel = useEnumLabel();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const lang = useChooseLocale();
  const th = useChooseTheme();
  if (!user) return null;
  const pill = (on: boolean) => `inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-md border text-[11.5px] font-semibold ${on ? 'border-taupe bg-taupe text-ivory dark:border-sage dark:bg-sage dark:text-charcoal' : 'border-line text-charcoal-soft hover:border-taupe/50 dark:border-night-3 dark:text-ivory/70'}`;
  const initials = user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <Dropdown label={t('header.account')} width="w-60" trigger={({ toggle, open }) => (
      <button type="button" onClick={toggle} className="ms-1 inline-flex items-center gap-2 rounded-full p-0.5 hover:ring-2 hover:ring-sand dark:hover:ring-night-3" aria-haspopup="menu" aria-expanded={open} aria-label={t('header.account')}>
        {user.avatar_url ? <img src={user.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" /> : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-taupe text-[12px] font-semibold text-ivory dark:bg-sage dark:text-charcoal">{initials}</span>
        )}
      </button>
    )}>
      {(close) => (
        <>
          <div className="border-b border-line px-3.5 py-3 dark:border-night-3">
            <p className="truncate text-[13px] font-semibold text-charcoal dark:text-ivory">{user.name}</p>
            <p className="truncate text-[12px] text-taupe dark:text-ivory/55">{user.email}</p>
            <p className="mt-1 text-[11px] uppercase tracking-wider text-taupe-light">{enumLabel('role', user.role)}</p>
          </div>
          {/* On phones the language and theme switches live here instead of the header. */}
          <div className="space-y-2.5 border-b border-line px-3.5 py-3 sm:hidden dark:border-night-3">
            <div role="group" aria-label={t('header.language')}>
              <p className="mb-1.5 text-[11px] uppercase tracking-wider text-taupe-light">{t('header.language')}</p>
              <div className="flex gap-1">
                {LOCALES.map((l) => <button key={l} type="button" lang={l} title={LOCALE_META[l].label} aria-pressed={lang.locale === l} className={pill(lang.locale === l)} onClick={() => { lang.choose(l); close(); }}>{LOCALE_META[l].short}</button>)}
              </div>
            </div>
            <div role="group" aria-label={t('header.theme')}>
              <p className="mb-1.5 text-[11px] uppercase tracking-wider text-taupe-light">{t('header.theme')}</p>
              <div className="flex gap-1">
                {THEME_OPTS.map(({ v, icon: Icon }) => <button key={v} type="button" title={t(`header.themes.${v}`)} aria-label={t(`header.themes.${v}`)} aria-pressed={th.theme === v} className={pill(th.theme === v)} onClick={() => th.choose(v)}><Icon className="h-4 w-4" /></button>)}
              </div>
            </div>
          </div>
          <MenuItem icon={<UserRound className="h-4 w-4" />} onClick={() => { close(); navigate('/admin/profile'); }}>{t('nav.profile')}</MenuItem>
          <MenuItem danger icon={<LogOut className="h-4 w-4" />} onClick={async () => { close(); await logout(); navigate('/admin/login', { replace: true }); }}>{t('auth.logout')}</MenuItem>
        </>
      )}
    </Dropdown>
  );
}
