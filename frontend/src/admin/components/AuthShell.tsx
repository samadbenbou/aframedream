import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Logo } from '@/components/brand/Logo';
import { ApiError } from '@/lib/api';
import { useT } from '../core/i18n';
import { LanguageMenu, ThemeMenu } from './HeaderMenus';

export const AUTH_LINK = 'text-taupe underline underline-offset-4 hover:text-charcoal dark:text-ivory/70 dark:hover:text-ivory';

/** Frame of the screens shown before signing in: login, forgotten password, choosing a password. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { t } = useT();
  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-[1.05fr_1fr] dark:bg-night">
      <div className="relative hidden overflow-hidden bg-charcoal lg:block">
        <svg className="absolute inset-0 h-full w-full opacity-[0.16]" viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <g fill="none" stroke="#F7F5F0" strokeWidth="1">
            {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M${400 - i * 70} ${820} L400 ${140 + i * 18} L${400 + i * 70} 820`} />)}
            <path d="M0 820 H800" />
          </g>
        </svg>
        <div className="relative flex h-full flex-col justify-between p-14 text-ivory">
          <Logo variant="white" className="h-12 self-start" />
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-sage">{t('auth.side_eyebrow')}</p>
            <p className="mt-4 max-w-md text-[30px] font-semibold leading-tight">{t('auth.side_title')}</p>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-ivory/70">{t('auth.side_text')}</p>
          </div>
          <p className="text-[12px] text-ivory/45">© {new Date().getFullYear()} A-FRAME DREAM · Gueliz, Marrakech</p>
        </div>
      </div>
      <div className="flex flex-col">
        <div className="flex justify-end gap-1 p-4"><LanguageMenu /><ThemeMenu /></div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16">
          <div className="w-full max-w-sm">
            <div className="mb-10 lg:hidden"><span className="dark:hidden"><Logo /></span><span className="hidden dark:block"><Logo variant="white" /></span></div>
            <h1 className="text-[24px] font-semibold text-charcoal dark:text-ivory">{title}</h1>
            {subtitle && <p className="mt-1.5 text-[13.5px] text-taupe dark:text-ivory/55">{subtitle}</p>}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Notice({ tone, className, children }: { tone: 'error' | 'success'; className?: string; children: ReactNode }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={clsx(
        'rounded-md border px-3.5 py-2.5 text-[13px] leading-relaxed',
        tone === 'error'
          ? 'border-[#e8c1bb] bg-[#f5e1de] text-[#8a352c] dark:border-[#8a352c]/50 dark:bg-[#8a352c]/25 dark:text-[#eba79d]'
          : 'border-sage/50 bg-sage/15 text-charcoal dark:text-ivory',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Message for errors that are not about a field. Says so when no API answers, as on a host that only serves the pages. */
export function useAuthError() {
  const { t } = useT();
  return (e: unknown): string => {
    if (e instanceof ApiError && e.status === 429) return t('auth.too_many');
    if (e instanceof ApiError && e.fromApi) return e.message;
    return t('auth.server_unavailable');
  };
}
