import { OFFICIAL_LOGO_INSTALLED } from '@/config/brand';
import clsx from 'clsx';

type Variant = 'primary' | 'white';

/**
 * A-FRAME DREAM logo.
 * When OFFICIAL_LOGO_INSTALLED is true the official SVG masters in /public/brand are used untouched.
 * Until then a provisional symbol + text wordmark is shown (documented in docs/BRAND.md).
 */
export function Logo({ variant = 'primary', className, symbolOnly = false, title = 'A-FRAME DREAM' }: {
  variant?: Variant; className?: string; symbolOnly?: boolean; title?: string;
}) {
  const white = variant === 'white';
  if (OFFICIAL_LOGO_INSTALLED) {
    const src = symbolOnly ? (white ? '/brand/symbol-white.svg' : '/brand/symbol.svg') : white ? '/brand/logo-white.svg' : '/brand/logo-primary.svg';
    return <img src={src} alt={title} className={clsx(symbolOnly ? 'h-9 w-auto' : 'h-11 w-auto min-w-[140px]', className)} />;
  }
  return (
    <span className={clsx('inline-flex items-center gap-3', className)} aria-label={title} role="img" dir="ltr">
      <Symbol white={white} className={symbolOnly ? 'h-9 w-auto' : 'h-9 w-auto shrink-0'} />
      {!symbolOnly && (
        <span className={clsx('flex flex-col leading-none font-sans', white ? 'text-ivory' : 'text-taupe')} aria-hidden="true">
          <span className="text-[15px] font-semibold tracking-[0.28em]">A-FRAME</span>
          <span className={clsx('mt-1 text-[10.5px] font-medium tracking-[0.62em]', white ? 'text-ivory/80' : 'text-sage')}>DREAM</span>
        </span>
      )}
    </span>
  );
}

export function Symbol({ white = false, className }: { white?: boolean; className?: string }) {
  const a = white ? '#FFFFFF' : '#716B63';
  const b = white ? '#FFFFFF' : '#B0AE8F';
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true" focusable="false">
      <g fill="none" strokeWidth="3" strokeLinejoin="miter">
        <path d="M48 10 L88 90 L8 90 Z" stroke={a} />
        <path d="M72 10 L112 90 L32 90 Z" stroke={b} />
        <path d="M60 52 L79 90 L41 90 Z" stroke={a} />
      </g>
    </svg>
  );
}
