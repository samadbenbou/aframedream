import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Globe, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { LOCALE_META, LOCALES, type Locale } from '@/lib/locales';
import { useSite } from '../context';
import { useAlternatePaths } from '../hooks';

export function LanguageSwitcher({ variant = 'dropdown', onNavigate }: { variant?: 'dropdown' | 'inline'; onNavigate?: () => void }) {
  const { locale } = useSite();
  const { t } = useTranslation('site');
  const paths = useAlternatePaths();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  if (variant === 'inline') {
    return (
      <nav aria-label={t('nav.language')} className="flex gap-2">
        {(LOCALES as readonly Locale[]).map((l) => (
          <Link key={l} to={paths[l]} lang={l} hrefLang={l} onClick={onNavigate} aria-current={l === locale ? 'true' : undefined}
            className={clsx('min-w-12 border px-3 py-2 text-center text-[12px] font-medium tracking-[0.1em]', l === locale ? 'border-charcoal bg-charcoal text-ivory' : 'border-line text-charcoal')}>
            {LOCALE_META[l].short}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label={`${t('nav.language')}: ${LOCALE_META[locale].label}`}
        className="inline-flex h-10 items-center gap-1.5 px-2 text-[12px] font-medium tracking-[0.12em] text-charcoal transition-colors hover:text-taupe">
        <Globe className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        {LOCALE_META[locale].short}
        <ChevronDown className={clsx('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open && (
        <ul className="absolute end-0 top-full z-50 mt-2 min-w-44 border border-line bg-ivory py-2 shadow-[0_20px_40px_-24px_rgba(48,46,42,0.35)]">
          {(LOCALES as readonly Locale[]).map((l) => (
            <li key={l}>
              <Link to={paths[l]} lang={l} hrefLang={l} onClick={() => { setOpen(false); onNavigate?.(); }} aria-current={l === locale ? 'true' : undefined}
                className={clsx('flex items-center justify-between gap-6 px-4 py-2.5 text-[13px] hover:bg-sand-light', l === locale ? 'text-charcoal font-medium' : 'text-charcoal-soft')}>
                <span>{LOCALE_META[l].label}</span>
                <span className="text-[11px] tracking-[0.12em] text-taupe">{LOCALE_META[l].short}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
