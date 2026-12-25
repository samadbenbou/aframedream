/* Recharts wrappers in the brand palette (only loaded by pages that render charts). */
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useSyncExternalStore } from 'react';
import { useTheme } from '../core/theme';

const RM = '(prefers-reduced-motion: reduce)';
/** Charts don't animate for users who asked the OS for reduced motion. */
function useAnimate() {
  return !useSyncExternalStore(
    (cb) => { const m = window.matchMedia(RM); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => window.matchMedia(RM).matches,
    () => false,
  );
}

export function usePalette() {
  const { resolved } = useTheme();
  const dark = resolved === 'dark';
  return {
    dark,
    series: dark ? ['#B0AE8F', '#D8CDBA', '#8F8980', '#E9E2D6', '#CFCDB6', '#716B63'] : ['#716B63', '#B0AE8F', '#D8CDBA', '#302E2A', '#8F8980', '#CFCDB6'],
    grid: dark ? '#34322d' : '#E4DED3',
    axis: dark ? 'rgba(247,245,240,0.55)' : '#716B63',
    tooltipBg: dark ? '#282622' : '#FFFFFF',
    tooltipBorder: dark ? '#34322d' : '#E4DED3',
    text: dark ? '#F7F5F0' : '#302E2A',
  };
}

interface Series { key: string; label: string; color?: string }
type Fmt = (v: number) => string;

function tooltipStyle(p: ReturnType<typeof usePalette>) {
  return {
    contentStyle: { background: p.tooltipBg, border: `1px solid ${p.tooltipBorder}`, borderRadius: 8, fontSize: 12, color: p.text },
    labelStyle: { color: p.text, fontWeight: 600, marginBottom: 4 },
    itemStyle: { color: p.text },
    cursor: { fill: p.dark ? 'rgba(247,245,240,0.05)' : 'rgba(113,107,99,0.06)' },
  };
}

export function BarsChart({ data, xKey, series, stacked, height = 260, valueFormatter, xFormatter }: {
  data: Array<Record<string, unknown>>; xKey: string; series: Series[]; stacked?: boolean; height?: number; valueFormatter?: Fmt; xFormatter?: (v: string) => string;
}) {
  const p = usePalette();
  const animate = useAnimate();
  return (
    <div style={{ height }} dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }} barCategoryGap={!stacked && series.length > 1 ? "18%" : "28%"} barGap={1}>
          <CartesianGrid vertical={false} stroke={p.grid} />
          <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={{ fill: p.axis, fontSize: 11 }} tickFormatter={xFormatter} interval="preserveStartEnd" />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: p.axis, fontSize: 11 }} width={valueFormatter ? 64 : 32} allowDecimals={false} tickFormatter={valueFormatter} />
          <Tooltip {...tooltipStyle(p)} formatter={(v) => (valueFormatter ? valueFormatter(Number(v)) : String(v))} labelFormatter={(l) => (xFormatter ? xFormatter(String(l)) : String(l))} />
          {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: p.axis }} />}
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} stackId={stacked ? 'a' : undefined} fill={s.color ?? p.series[i % p.series.length]}
              radius={stacked ? (i === series.length - 1 ? [3, 3, 0, 0] : 0) : [3, 3, 0, 0]} maxBarSize={36} isAnimationActive={animate} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AreaSeriesChart({ data, xKey, series, height = 260, valueFormatter, xFormatter }: {
  data: Array<Record<string, unknown>>; xKey: string; series: Series[]; height?: number; valueFormatter?: Fmt; xFormatter?: (v: string) => string;
}) {
  const p = usePalette();
  const animate = useAnimate();
  return (
    <div style={{ height }} dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color ?? p.series[i]} stopOpacity={0.28} />
                <stop offset="100%" stopColor={s.color ?? p.series[i]} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke={p.grid} />
          <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={{ fill: p.axis, fontSize: 11 }} tickFormatter={xFormatter} interval="preserveStartEnd" />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: p.axis, fontSize: 11 }} width={valueFormatter ? 72 : 32} tickFormatter={valueFormatter} />
          <Tooltip {...tooltipStyle(p)} formatter={(v) => (valueFormatter ? valueFormatter(Number(v)) : String(v))} labelFormatter={(l) => (xFormatter ? xFormatter(String(l)) : String(l))} />
          {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: p.axis }} />}
          {series.map((s, i) => (
            <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color ?? p.series[i]} strokeWidth={2} fill={`url(#g-${s.key})`} isAnimationActive={animate} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data, height = 220 }: { data: Array<{ name: string; value: number }>; height?: number }) {
  const p = usePalette();
  const animate = useAnimate();
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="@container">
      <div className="grid items-center gap-4 @[30rem]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div style={{ height }} dir="ltr" className="relative mx-auto w-full max-w-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={data.length > 1 ? 2 : 0} stroke="none" isAnimationActive={animate}>
                {data.map((_, i) => <Cell key={i} fill={p.series[i % p.series.length]} />)}
              </Pie>
              <Tooltip {...tooltipStyle(p)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[22px] font-semibold tabular-nums text-charcoal dark:text-ivory">{total}</span>
          </div>
        </div>
        <ul className="space-y-1.5 text-[12.5px]">
          {data.map((d, i) => (
            <li key={d.name} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.series[i % p.series.length] }} />
              <span className="min-w-0 flex-1 truncate text-charcoal-soft dark:text-ivory/75" title={d.name}>{d.name}</span>
              <span className="tabular-nums font-medium text-charcoal dark:text-ivory">{d.value}</span>
              <span className="w-10 text-end tabular-nums text-taupe-light">{total ? Math.round((d.value / total) * 100) : 0}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function HBarsChart({ data, height }: { data: Array<{ name: string; value: number }>; height?: number }) {
  const p = usePalette();
  const animate = useAnimate();
  const h = height ?? Math.max(140, data.length * 38 + 20);
  return (
    <div style={{ height: h }} dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke={p.grid} />
          <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: p.axis, fontSize: 11 }} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} tick={{ fill: p.axis, fontSize: 11.5 }} width={150} />
          <Tooltip {...tooltipStyle(p)} />
          <Bar dataKey="value" fill={p.series[0]} radius={[0, 3, 3, 0]} maxBarSize={22} isAnimationActive={animate} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default BarsChart;
