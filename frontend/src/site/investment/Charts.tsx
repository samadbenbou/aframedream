import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink } from 'lucide-react';
import type { MarketSeriesData } from '@/lib/types';
import { formatNumber } from '@/lib/locales';
import { useSite } from '../context';
import { unitLabel } from './marketData';

/**
 * Lightweight, dependency-free SVG charts for the public site (no charting library in the public bundle).
 * Single series → one brand colour, no legend; recessive hairline grid; selective direct labels (latest + peak);
 * per-mark hover tooltip; an accessible data table travels with every chart.
 */

const C = { mark: 'var(--color-glow)', markHover: '#f0f5f2', grid: '#2a3b36', axis: '#6d817a', text: '#b9c7c1', surface: '#13231f' };
const PAD = { top: 28, right: 8, bottom: 30, left: 44 };

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function niceScale(max: number, ticks = 4) {
  if (max <= 0) return { max: 1, step: 0.25 };
  const raw = max / ticks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  return { max: Math.ceil(max / step) * step, step };
}

/** Bar with a 4px rounded data-end and a square baseline. */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

export function SeriesChart({ title, note, series, height = 280 }: { title: string; note?: string | null; series: MarketSeriesData; height?: number }) {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();
  const points = series.points ?? [];
  const unit = unitLabel(series.unit, t);
  const fmt = (v: number) => formatNumber(v, locale, { maximumFractionDigits: v < 10 ? 2 : 1 });
  const isLine = series.chart === 'line';

  const geo = useMemo(() => {
    const W = Math.max(width, 240);
    const plotW = W - PAD.left - PAD.right;
    const plotH = height - PAD.top - PAD.bottom;
    const maxV = Math.max(0, ...points.map((p) => p.value));
    const { max, step } = niceScale(maxV);
    const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
    const band = plotW / Math.max(points.length, 1);
    const numeric = points.every((p) => /^\d{4}$/.test(p.label));
    const minL = numeric ? Math.min(...points.map((p) => +p.label)) : 0;
    const maxL = numeric ? Math.max(...points.map((p) => +p.label)) : 0;
    // Lines use a proportional time axis when labels are years (so gaps such as 2020–2021 are not hidden).
    const x = (i: number) =>
      isLine && numeric && maxL > minL
        ? PAD.left + 12 + ((+points[i].label - minL) / (maxL - minL)) * (plotW - 24)
        : PAD.left + band * i + band / 2;
    const ticks: number[] = [];
    for (let v = 0; v <= max + 1e-9; v += step) ticks.push(+v.toFixed(6));
    const peak = points.reduce((best, p, i) => (p.value > points[best].value ? i : best), 0);
    return { W, plotW, plotH, y, x, band, ticks, peak, barW: Math.min(24, band * 0.6) };
  }, [width, height, points, isLine]);

  const labelled = new Set([points.length - 1, geo.peak]);
  const linePath = points.map((p, i) => `${i ? 'L' : 'M'}${geo.x(i)},${geo.y(p.value)}`).join('');
  const areaPath = points.length ? `${linePath}L${geo.x(points.length - 1)},${geo.y(0)}L${geo.x(0)},${geo.y(0)}Z` : '';

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isLine) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    let best = 0;
    points.forEach((_, i) => { if (Math.abs(geo.x(i) - mx) < Math.abs(geo.x(best) - mx)) best = i; });
    setHover(best);
  };

  return (
    <figure className="glass p-5 sm:p-7" aria-labelledby={titleId}>
      <div className="flex items-baseline justify-between gap-4">
        <figcaption id={titleId} className="text-[17px] font-medium text-mist">{title}</figcaption>
        {unit && <span className="shrink-0 text-[13px] text-mist-dim">{unit}</span>}
      </div>
      {note && <p className="mt-1 text-[13px] leading-relaxed text-mist-dim">{note}</p>}
      <div ref={wrapRef} className="relative mt-5" dir="ltr">
        {width > 0 && (
          <svg width={geo.W} height={height} role="img" aria-label={title} className="block overflow-visible"
            onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
            {geo.ticks.map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={geo.W - PAD.right} y1={geo.y(v)} y2={geo.y(v)} stroke={C.grid} strokeWidth={1} shapeRendering="crispEdges" />
                <text x={PAD.left - 10} y={geo.y(v)} dy="0.32em" textAnchor="end" fontSize={11} fill={C.text}>{fmt(v)}</text>
              </g>
            ))}
            {points.map((p, i) => (
              <text key={p.label} x={geo.x(i)} y={height - 8} textAnchor="middle" fontSize={11} fill={C.text}
                fontWeight={i === points.length - 1 ? 600 : 400}>{p.label}</text>
            ))}

            {!isLine && points.map((p, i) => {
              const top = geo.y(p.value);
              const h = geo.y(0) - top;
              return (
                <g key={p.label} onPointerEnter={() => setHover(i)}>
                  <rect x={geo.x(i) - geo.band / 2} y={PAD.top} width={geo.band} height={geo.plotH} fill="transparent" />
                  <path d={barPath(geo.x(i) - geo.barW / 2, top, geo.barW, h)} fill={hover === i ? C.markHover : C.mark} style={{ transition: 'fill .15s' }} />
                  {labelled.has(i) && hover === null && (
                    <text x={geo.x(i)} y={top - 8} textAnchor="middle" fontSize={12} fontWeight={600} fill="#f0f5f2">{fmt(p.value)}</text>
                  )}
                </g>
              );
            })}

            {isLine && points.length > 0 && (
              <>
                <path d={areaPath} fill={C.mark} opacity={0.1} />
                <path d={linePath} fill="none" stroke={C.mark} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {hover !== null && <line x1={geo.x(hover)} x2={geo.x(hover)} y1={PAD.top} y2={geo.y(0)} stroke={C.axis} strokeWidth={1} />}
                {points.map((p, i) => (
                  <circle key={p.label} cx={geo.x(i)} cy={geo.y(p.value)} r={hover === i ? 5 : 4} fill={hover === i ? C.markHover : C.mark} stroke={C.surface} strokeWidth={2} />
                ))}
                {[...labelled].map((i) => hover === null && points[i] && (
                  <text key={i} x={geo.x(i)} y={geo.y(points[i].value) - 12} textAnchor="middle" fontSize={12} fontWeight={600} fill="#f0f5f2">{fmt(points[i].value)}</text>
                ))}
              </>
            )}
            <line x1={PAD.left} x2={geo.W - PAD.right} y1={geo.y(0)} y2={geo.y(0)} stroke={C.axis} strokeWidth={1} shapeRendering="crispEdges" />
          </svg>
        )}
        {hover !== null && points[hover] && (
          <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-ink-2 px-3 py-2 text-[13px] text-mist shadow-lg"
            style={{ left: geo.x(hover), top: geo.y(points[hover].value) - 10 }}>
            <span className="block text-mist-dim">{points[hover].label}</span>
            <span className="font-medium">{fmt(points[hover].value)} {unit}</span>
          </div>
        )}
        {width === 0 && <div style={{ height }} />}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[13px] text-mist-dim">
        {series.source && (
          <span>{t('investment.market.source')}: {series.source_url
            ? <a href={series.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline decoration-white/40 underline-offset-4 hover:text-mist">{series.source}<ExternalLink className="h-3 w-3" aria-hidden="true" /></a>
            : series.source}</span>
        )}
        <details className="group">
          <summary className="cursor-pointer select-none text-mist-dim underline decoration-white/40 underline-offset-4 hover:text-mist">{t('investment.market.viewTable')}</summary>
          <table className="mt-3 w-full min-w-48 border-collapse text-start text-[15px]">
            <caption className="sr-only">{title}</caption>
            <thead><tr className="border-b border-white/12"><th scope="col" className="py-1.5 pe-6 text-start font-medium">{t('investment.market.year')}</th><th scope="col" className="py-1.5 text-end font-medium">{unit || t('investment.market.value')}</th></tr></thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.label} className="border-b border-white/12"><th scope="row" className="py-1.5 pe-6 text-start font-normal">{p.label}</th><td className="py-1.5 text-end tabular-nums">{fmt(p.value)}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </figure>
  );
}
