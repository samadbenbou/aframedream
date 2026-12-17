import { lazy, Suspense, type ComponentProps } from 'react';
import { Skeleton } from './ui';

const LBars = lazy(() => import('./charts').then((m) => ({ default: m.BarsChart })));
const LArea = lazy(() => import('./charts').then((m) => ({ default: m.AreaSeriesChart })));
const LDonut = lazy(() => import('./charts').then((m) => ({ default: m.DonutChart })));
const LHBars = lazy(() => import('./charts').then((m) => ({ default: m.HBarsChart })));

type BarsProps = ComponentProps<typeof import('./charts').BarsChart>;
type AreaProps = ComponentProps<typeof import('./charts').AreaSeriesChart>;
type DonutProps = ComponentProps<typeof import('./charts').DonutChart>;
type HBarsProps = ComponentProps<typeof import('./charts').HBarsChart>;

const fallback = () => <Skeleton className="h-full w-full" />;
export const Bars = (p: BarsProps) => <Suspense fallback={<div style={{ height: p.height ?? 260 }}>{fallback()}</div>}><LBars {...p} /></Suspense>;
export const AreaSeries = (p: AreaProps) => <Suspense fallback={<div style={{ height: p.height ?? 260 }}>{fallback()}</div>}><LArea {...p} /></Suspense>;
export const Donut = (p: DonutProps) => <Suspense fallback={<div style={{ height: p.height ?? 240 }}>{fallback()}</div>}><LDonut {...p} /></Suspense>;
export const HBars = (p: HBarsProps) => <Suspense fallback={<div style={{ height: p.height ?? 200 }}>{fallback()}</div>}><LHBars {...p} /></Suspense>;
