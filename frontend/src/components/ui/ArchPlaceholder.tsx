import { useId } from 'react';
/**
 * Branded architectural line-art used wherever a CMS image has not been uploaded yet.
 * Deliberately illustrative (not a fake photograph) — in the official palette.
 */
import clsx from 'clsx';

export type ArchVariant = 'cabin' | 'pool' | 'landscape' | 'structure' | 'interior' | 'deck';

const T = '#716B63'; // taupe
const S = '#B0AE8F'; // sage

function Art({ variant }: { variant: ArchVariant }) {
  switch (variant) {
    case 'pool':
      return (
        <g fill="none" strokeWidth="1.4">
          <path d="M0 210 H400" stroke={T} />
          <path d="M70 232 L330 232 L360 272 L40 272 Z" stroke={T} />
          {[244, 254, 264].map((y, i) => <path key={y} d={`M${92 - i * 10} ${y} q20 -5 40 0 t40 0 t40 0 t40 0 t40 0 t40 0`} stroke={S} />)}
          <path d="M250 210 L250 120 M250 120 l-34 18 M250 120 l34 18 M250 120 l-18 32 M250 120 l18 32" stroke={S} />
          <path d="M60 210 L100 130 L140 210" stroke={T} />
          <path d="M84 210 L100 176 L116 210" stroke={S} />
        </g>
      );
    case 'landscape':
      return (
        <g fill="none" strokeWidth="1.4">
          <circle cx="300" cy="80" r="26" stroke={S} />
          <path d="M0 200 Q80 150 160 190 T320 180 T400 190" stroke={S} />
          <path d="M0 236 Q100 196 200 226 T400 218" stroke={T} />
          {[[80, 222], [150, 214], [250, 222], [330, 212]].map(([x, y]) => (
            <g key={x}>
              <path d={`M${x} ${y} V${y - 30}`} stroke={T} />
              <circle cx={x} cy={y - 42} r="15" stroke={S} />
              <circle cx={x - 12} cy={y - 34} r="9" stroke={S} />
            </g>
          ))}
          <path d="M0 270 H400" stroke={T} strokeDasharray="2 6" />
        </g>
      );
    case 'structure':
      return (
        <g fill="none" strokeWidth="1.4">
          <path d="M0 250 H400" stroke={T} />
          {[0, 1, 2, 3, 4].map((i) => {
            const o = i * 22;
            return <path key={i} d={`M${110 + o} ${250 - o * 0.35} L${200 + o} ${70 - o * 0.35} L${290 + o} ${250 - o * 0.35}`} stroke={i === 0 ? T : S} />;
          })}
          <path d="M200 70 L288 40" stroke={T} />
          <path d="M150 170 L250 170" stroke={T} />
        </g>
      );
    case 'interior':
      return (
        <g fill="none" strokeWidth="1.4">
          <path d="M40 270 L200 30 L360 270 Z" stroke={T} />
          <path d="M100 180 H300" stroke={T} />
          <path d="M120 270 V230 H190 V270 M210 250 H290" stroke={S} />
          <path d="M150 180 V160 M250 180 V160 M150 160 H250" stroke={S} />
          <circle cx="200" cy="110" r="10" stroke={S} />
          <path d="M200 30 V100" stroke={S} />
        </g>
      );
    case 'deck':
      return (
        <g fill="none" strokeWidth="1.4">
          {[60, 140, 220, 300].map((x) => <path key={x} d={`M${x} 250 V120`} stroke={T} />)}
          <path d="M40 120 H340" stroke={T} />
          {[60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((x) => <path key={x} d={`M${x} 112 L${x + 14} 128`} stroke={S} />)}
          {[250, 262, 274].map((y) => <path key={y} d={`M20 ${y} H380`} stroke={y === 250 ? T : S} />)}
          <path d="M150 250 V215 H205 V250 M165 215 V200" stroke={S} />
        </g>
      );
    case 'cabin':
    default:
      return (
        <g fill="none" strokeWidth="1.4">
          <path d="M0 250 H400" stroke={T} />
          <path d="M110 250 L200 70 L290 250" stroke={T} />
          <path d="M136 250 L200 122 L264 250" stroke={S} />
          <path d="M200 122 V250 M168 186 H232 M184 250 V214 H216 V250" stroke={S} />
          <path d="M290 250 L326 250 M74 250 L110 250" stroke={T} strokeDasharray="3 5" />
          {[[52, 250], [348, 250]].map(([x, y]) => (
            <g key={x}>
              <path d={`M${x} ${y} V${y - 34}`} stroke={T} />
              <circle cx={x} cy={y - 48} r="16" stroke={S} />
            </g>
          ))}
        </g>
      );
  }
}

export function ArchPlaceholder({ variant = 'cabin', className, label, tone = 'sand' }: {
  variant?: ArchVariant; className?: string; label?: string; tone?: 'sand' | 'ivory';
}) {
  const gridId = `afd-grid-${useId().replace(/:/g, '')}`;
  return (
    <div className={clsx('relative overflow-hidden', tone === 'sand' ? 'bg-sand-light' : 'bg-ivory', 'in-[.site]:bg-ink-2', className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id={gridId} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0 H0 V20" fill="none" stroke="#D8CDBA" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill={`url(#${gridId})`} opacity="0.55" className="in-[.site]:opacity-10" />
        <Art variant={variant} />
      </svg>
    </div>
  );
}

const VARIANTS: ArchVariant[] = ['cabin', 'structure', 'landscape', 'pool', 'deck', 'interior'];
/** Deterministic variant for an id/index so grids look varied. */
export function variantFor(seed: number | string | undefined, preferred?: ArchVariant): ArchVariant {
  if (preferred) return preferred;
  const n = typeof seed === 'number' ? seed : String(seed ?? '').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return VARIANTS[Math.abs(n) % VARIANTS.length];
}
