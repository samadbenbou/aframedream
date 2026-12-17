/**
 * Construction timeline. Each stage owns a slice of the global scroll progress (overlaps make transitions fluid).
 * Part components read `stageT(p, key)` (0 → 1 inside their slice) and animate independently.
 */
export const STAGES = [
  { key: 'ground', start: 0.0, end: 0.1 },
  { key: 'foundation', start: 0.08, end: 0.19 },
  { key: 'frame', start: 0.17, end: 0.4 },
  { key: 'roof', start: 0.37, end: 0.5 },
  { key: 'panels', start: 0.47, end: 0.62 },
  { key: 'openings', start: 0.59, end: 0.71 },
  { key: 'finish', start: 0.68, end: 0.81 },
  { key: 'landscape', start: 0.78, end: 0.92 },
  { key: 'complete', start: 0.89, end: 1.0 },
] as const;

export type StageKey = (typeof STAGES)[number]['key'];

const byKey = Object.fromEntries(STAGES.map((s) => [s.key, s])) as Record<StageKey, (typeof STAGES)[number]>;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Local 0→1 progress of a stage. */
export const stageT = (p: number, key: StageKey) => clamp01((p - byKey[key].start) / (byKey[key].end - byKey[key].start));
/** Sub-window of a local progress value. */
export const sub = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Slight overshoot used for pieces "set" into place. */
export const easeBack = (t: number) => {
  const c1 = 1.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/** Caption index for a progress value (stage whose slice the progress is "most in"). */
export function stageIndexAt(p: number): number {
  let idx = 0;
  STAGES.forEach((s, i) => {
    if (p >= s.start + (s.end - s.start) * 0.25) idx = i;
  });
  return idx;
}
