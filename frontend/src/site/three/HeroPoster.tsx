import clsx from 'clsx';
import { useId, type CSSProperties } from 'react';

/**
 * Static architectural rendering of the finished A-frame (brand palette, golden hour).
 * Shown instantly as the hero poster while the 3D scene loads, and as the fallback when WebGL is unavailable.
 */
export function HeroPoster({ layout, className, style }: { layout: 'ltr' | 'rtl' | 'portrait'; className?: string; style?: CSSProperties }) {
  const shift = layout === 'ltr' ? 250 : layout === 'rtl' ? -250 : 0;
  const u = `hp${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio={layout === 'portrait' ? 'xMidYMax slice' : 'xMidYMid slice'}
      className={clsx('h-full w-full', className)}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${u}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EFEBE3" />
          <stop offset="1" stopColor="#E6DFD2" />
        </linearGradient>
        <linearGradient id={`${u}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9c3b2" />
          <stop offset="1" stopColor="#ecd2aa" />
        </linearGradient>
        <linearGradient id={`${u}-roof`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#47433d" />
          <stop offset="1" stopColor="#2f2c28" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${u}-sky)`} />
      <path d="M0 560 C 180 500 320 520 470 545 C 640 470 820 500 980 530 C 1140 480 1330 500 1600 540 L1600 640 L0 640 Z" fill="#DCD3C3" />
      <path d="M0 600 C 260 560 520 590 760 585 C 1020 560 1300 580 1600 590 L1600 900 L0 900 Z" fill="#D9CFBE" />
      <g transform={`translate(${shift} 0)`}>
        {/* ground shadow */}
        <ellipse cx="840" cy="676" rx="380" ry="26" fill="#c9bea9" opacity="0.7" />
        {/* slab */}
        <path d="M612 650 L1020 650 L1120 628 L736 618 Z" fill="#cbc4b8" />
        {/* side roof plane (perspective) */}
        <path d="M800 288 L1010 262 L1146 622 L936 650 Z" fill={`url(#${u}-roof)`} />
        <path d="M800 288 L1010 262" stroke="#2f2d2a" strokeWidth="6" />
        {Array.from({ length: 14 }).map((_, i) => {
          const t = i / 13;
          const x1 = 800 + 210 * t;
          const y1 = 288 - 26 * t;
          const x2 = 936 + 210 * t;
          const y2 = 650 - 28 * t;
          return <path key={i} d={`M${x1} ${y1} L${x2} ${y2}`} stroke="#5a5650" strokeWidth="1.2" opacity="0.55" />;
        })}
        {/* front gable */}
        <path d="M664 650 L800 288 L936 650 Z" fill="#b99a74" />
        <path d="M684 642 L800 326 L916 642 Z" fill={`url(#${u}-glass)`} />
        <path d="M800 326 V642 M742 484 V642 M858 484 V642 M716 556 H884" stroke="#2f2d2a" strokeWidth="3" />
        <rect x="782" y="578" width="36" height="64" fill="#3d3934" />
        {/* deck */}
        <path d="M600 650 L960 650 L1010 700 L548 700 Z" fill="#a98a63" />
        <path d="M600 650 L960 650" stroke="#7b5f40" strokeWidth="2" />
        {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M${560 + i * 56} 700 L${606 + i * 45} 650`} stroke="#8f7252" strokeWidth="1" opacity="0.5" />)}
        {/* pool */}
        <path d="M1030 690 L1260 680 L1330 730 L1080 744 Z" fill="#9fb2ad" stroke="#c6b9a3" strokeWidth="6" />
        {/* trees */}
        {[
          [520, 600, 54], [470, 620, 40], [1210, 560, 60], [1265, 590, 44], [1380, 610, 38],
        ].map(([x, y, r], i) => (
          <g key={i}>
            <path d={`M${x} ${y + r * 0.6} V${y + r * 1.6}`} stroke="#6f675c" strokeWidth="6" />
            <circle cx={x} cy={y} r={r} fill={i % 2 ? '#a7a586' : '#9c9a7c'} />
            <circle cx={x + r * 0.55} cy={y + r * 0.2} r={r * 0.62} fill={i % 2 ? '#9c9a7c' : '#b0ae8f'} />
          </g>
        ))}
        {/* shrubs */}
        {[560, 590, 980, 1012, 1040].map((x, i) => <ellipse key={x} cx={x} cy={706 + (i % 2) * 6} rx="22" ry="14" fill={i % 2 ? '#8b896d' : '#b0ae8f'} />)}
      </g>
    </svg>
  );
}
