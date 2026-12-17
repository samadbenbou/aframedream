/** Tiny external store holding the scroll progress (0 → 1). Avoids React re-renders on every scroll frame. */
export interface ProgressStore {
  get(): number;
  set(value: number): void;
  subscribe(fn: (value: number) => void): () => void;
}

export function createProgressStore(initial = 0): ProgressStore {
  let value = initial;
  const subs = new Set<(v: number) => void>();
  return {
    get: () => value,
    set: (v) => {
      const next = Math.min(1, Math.max(0, v));
      if (next === value) return;
      value = next;
      subs.forEach((fn) => fn(next));
    },
    subscribe: (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}
