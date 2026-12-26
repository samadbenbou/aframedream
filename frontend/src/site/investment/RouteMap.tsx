import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Schematic map of the RN8 corridor between Marrakech and the Atlantic coast at Essaouira.
 * Positions come from real coordinates (equirectangular projection around 31.5°N), simplified for legibility.
 * The project zone is shown as the corridor between the two cities — no exact parcel is implied.
 */
const W = 800;
const H = 460;
const TOP = 110; // crop the empty northern band
const px = (lon: number) => (lon + 10) * 300 + 40;
const py = (lat: number) => (32.3 - lat) * 352;

const MARRAKECH = { x: px(-7.99), y: py(31.63) };
const ESSAOUIRA = { x: px(-9.75), y: py(31.51) };
const COAST: Array<[number, number]> = [[-9.24, 32.32], [-9.33, 32.05], [-9.48, 31.85], [-9.66, 31.65], [-9.78, 31.51], [-9.81, 31.35], [-9.83, 31.05], [-9.86, 30.9]];
const ROUTE = `M${MARRAKECH.x},${MARRAKECH.y} C${px(-8.3)},${py(31.6)} ${px(-8.55)},${py(31.55)} ${px(-8.76)},${py(31.54)}
  S${px(-9.2)},${py(31.5)} ${px(-9.4)},${py(31.53)} S${px(-9.62)},${py(31.52)} ${ESSAOUIRA.x},${ESSAOUIRA.y}`;

export function RouteMap({ label }: { label?: string }) {
  const { t } = useTranslation('site');
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const coast = COAST.map(([lon, lat]) => `${px(lon)},${py(lat)}`).join(' ');
  const ocean = `M0,0 L${px(-9.24)},0 L${coast.split(' ').join(' L')} L${px(-9.86)},${H} L0,${H} Z`;
  const atlas = [[-8.7, 31.02], [-8.45, 31.08], [-8.2, 31.12], [-7.95, 31.16], [-7.72, 31.2]];

  return (
    <figure className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#13231f]">
      <svg viewBox={`0 ${TOP} ${W} ${H - TOP}`} className="block h-auto w-full" role="img" aria-labelledby={`${uid}-t ${uid}-d`} direction="ltr">
        <title id={`${uid}-t`}>{label || t('investment.map.title')}</title>
        <desc id={`${uid}-d`}>{t('investment.map.description')}</desc>
        <defs>
          <pattern id={`${uid}-grid`} width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="#1d312c" strokeWidth="1" />
          </pattern>
          <pattern id={`${uid}-waves`} width="24" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 6 Q6 2 12 6 T24 6" fill="none" stroke="#2f5560" strokeWidth="1" />
          </pattern>
          <linearGradient id={`${uid}-zone`} x1="0" x2="1">
            <stop offset="0" stopColor="var(--color-glow)" stopOpacity="0" />
            <stop offset="0.2" stopColor="var(--color-glow)" stopOpacity="0.38" />
            <stop offset="0.8" stopColor="var(--color-glow)" stopOpacity="0.38" />
            <stop offset="1" stopColor="var(--color-glow)" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect y={TOP} width={W} height={H - TOP} fill={`url(#${uid}-grid)`} />
        {/* Atlantic Ocean */}
        <path d={ocean} fill="#12303a" />
        <path d={ocean} fill={`url(#${uid}-waves)`} opacity="0.7" />
        <polyline points={coast} fill="none" stroke="#5d8791" strokeWidth="1.5" />
        <text x="64" y="420" fontSize="12" letterSpacing="4" fill="#9fbfc7" fontStyle="italic" transform="rotate(-90 64 420)">{t('investment.map.ocean').toUpperCase()}</text>

        {/* High Atlas (schematic ridge) */}
        <g fill="none" stroke="#5b7069" strokeWidth="1.2">
          {atlas.map(([lon, lat], i) => {
            const x = px(lon); const y = py(lat);
            return <path key={i} d={`M${x - 26},${y + 14} L${x - 6},${y - 12} L${x + 4},${y - 2} L${x + 12},${y - 14} L${x + 32},${y + 14}`} />;
          })}
        </g>
        <text x={px(-8.45)} y={py(31.25)} fontSize="11" letterSpacing="2.5" fill="#9fb0a9" textAnchor="middle">{t('investment.map.atlas').toUpperCase()}</text>

        {/* Project zone along the corridor */}
        <rect x={px(-9.55)} y={py(31.66)} width={px(-8.35) - px(-9.55)} height={py(31.4) - py(31.66)} rx="46" fill={`url(#${uid}-zone)`} />
        <rect x={px(-9.5)} y={py(31.665)} width={px(-8.4) - px(-9.5)} height={py(31.395) - py(31.665)} rx="44" fill="none" stroke="#b9c7c1" strokeWidth="1" strokeDasharray="5 5" />
        <text x={(px(-9.5) + px(-8.4)) / 2} y={py(31.665) - 12} fontSize="12" fontWeight="600" letterSpacing="1.5" fill="#f0f5f2" textAnchor="middle">{t('investment.map.zone')}</text>

        {/* RN8 */}
        <path d={ROUTE} fill="none" stroke="#0b1614" strokeWidth="8" strokeLinecap="round" />
        <motion.path d={ROUTE} fill="none" stroke="#f0f5f2" strokeWidth="3" strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }} />
        <g transform={`translate(${px(-8.62)} ${py(31.545) + 30})`}>
          <rect x="-22" y="-12" width="44" height="22" rx="3" fill="#f0f5f2" />
          <text y="4" fontSize="12" fontWeight="700" fill="#0b1614" textAnchor="middle" letterSpacing="1">RN8</text>
        </g>

        {/* Cities */}
        {[
          { ...MARRAKECH, name: t('investment.map.marrakech'), anchor: 'end' as const, dx: -16, dy: -16 },
          { ...ESSAOUIRA, name: t('investment.map.essaouira'), anchor: 'start' as const, dx: 16, dy: -16 },
        ].map((c) => (
          <g key={c.name}>
            <circle cx={c.x} cy={c.y} r="16" fill="#f0f5f2" opacity="0.08" />
            <circle cx={c.x} cy={c.y} r="7" fill="#f0f5f2" stroke="#0b1614" strokeWidth="2.5" />
            <text x={c.x + c.dx} y={c.y + c.dy} fontSize="17" fontWeight="600" fill="#f0f5f2" textAnchor={c.anchor}>{c.name}</text>
          </g>
        ))}

        {/* North arrow & scale hint */}
        <g transform={`translate(${W - 48} ${TOP + 40})`} fill="#b9c7c1">
          <path d="M0,-18 L7,8 L0,3 L-7,8 Z" />
          <text y="26" fontSize="11" fontWeight="600" textAnchor="middle">N</text>
        </g>
        <g transform={`translate(${W - 160} ${H - 28})`}>
          <line x1="0" x2={(50 / 94.6) * 300} y1="0" y2="0" stroke="#b9c7c1" strokeWidth="2" />
          <line x1="0" x2="0" y1="-5" y2="5" stroke="#b9c7c1" strokeWidth="2" />
          <line x1={(50 / 94.6) * 300} x2={(50 / 94.6) * 300} y1="-5" y2="5" stroke="#b9c7c1" strokeWidth="2" />
          <text x={(25 / 94.6) * 300} y="-10" fontSize="11" fill="#b9c7c1" textAnchor="middle">50 km</text>
        </g>
      </svg>
      <figcaption className="flex items-center justify-between gap-4 border-t border-white/12 px-5 py-3 text-[13px] text-mist-dim">
        <span className="font-medium text-mist">{label || t('investment.map.title')}</span>
        <span>{t('investment.map.schematic')}</span>
      </figcaption>
    </figure>
  );
}
