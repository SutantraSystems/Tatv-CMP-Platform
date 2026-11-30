/** Time ranges and series for metric charts. */

export type RangeId = '1h' | '6h' | '24h' | '7d';

export const RANGES: { id: RangeId; label: string; points: number; stepMs: number }[] = [
  { id: '1h', label: 'Last hour', points: 60, stepMs: 60_000 },
  { id: '6h', label: 'Last 6 hours', points: 72, stepMs: 5 * 60_000 },
  { id: '24h', label: 'Last 24 hours', points: 96, stepMs: 15 * 60_000 },
  { id: '7d', label: 'Last 7 days', points: 84, stepMs: 2 * 3600_000 },
];
export const rangeOf = (id: RangeId) => RANGES.find((r) => r.id === id)!;

export interface Point {
  t: number;
  v: number;
}
export interface Series {
  name: string;
  points: Point[];
}

/** Timestamps for a window ending at `end`, aligned to the step so the same window gives the same data. */
export function timeline(range: RangeId, end = Date.now()): number[] {
  const r = rangeOf(range);
  const last = Math.floor(end / r.stepMs) * r.stepMs;
  return Array.from({ length: r.points }, (_, i) => last - (r.points - 1 - i) * r.stepMs);
}

export const avgOf = (p: Point[]) => (p.length ? Math.round((p.reduce((s, x) => s + x.v, 0) / p.length) * 10) / 10 : 0);
export const maxOf = (p: Point[]) => (p.length ? Math.max(...p.map((x) => x.v)) : 0);
export const lastOf = (p: Point[]) => p.at(-1)?.v ?? 0;
