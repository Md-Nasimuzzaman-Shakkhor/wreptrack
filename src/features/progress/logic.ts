// Pure progress logic for one exercise: date filters, personal best, previous-session change, record marking
// and chart data. No I/O and no clock (callers pass `today`), so it is easy to test and safe to run anywhere.
// Only COMPLETED workouts ever reach this code, and every number is a real saved value.

import {
  describeChange,
  fromKg,
  lowerIsBetter,
  type Change,
  type Convention,
  type Unit,
} from "@/features/sessions/weight";

export type HistoryPoint = {
  sessionId: string;
  /** "YYYY-MM-DD", the workout's local date */
  date: string;
  weight: number;
  unit: Unit;
  weightKg: number;
};

export type RangeKey = "7d" | "30d" | "3m" | "6m" | "all";

export const RANGES: readonly { key: RangeKey; label: string; name: string }[] = [
  { key: "7d", label: "7D", name: "7 days" },
  { key: "30d", label: "30D", name: "30 days" },
  { key: "3m", label: "3M", name: "3 months" },
  { key: "6m", label: "6M", name: "6 months" },
  { key: "all", label: "ALL", name: "All time" },
];

const DAY_MS = 86_400_000;

function parseDay(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isFinite(t) ? t : null;
}

function toIso(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

/** Calendar-month subtraction that clamps the day (31 Mar − 1 month = 28/29 Feb). */
function minusMonths(iso: string, months: number): string | null {
  const t = parseDay(iso);
  if (t === null) return null;
  const d = new Date(t);
  const total = d.getUTCFullYear() * 12 + d.getUTCMonth() - months;
  const y = Math.floor(total / 12);
  const m = total - y * 12;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return toIso(Date.UTC(y, m, Math.min(d.getUTCDate(), lastDay)));
}

/** First date (inclusive) a range covers, or null for "all time". Unknown `today` also means "all". */
export function rangeStart(range: RangeKey, today: string): string | null {
  const t = parseDay(today);
  if (range === "all" || t === null) return null;
  if (range === "7d") return toIso(t - 7 * DAY_MS);
  if (range === "30d") return toIso(t - 30 * DAY_MS);
  return minusMonths(today, range === "3m" ? 3 : 6);
}

export function filterRange(points: readonly HistoryPoint[], range: RangeKey, today: string): HistoryPoint[] {
  const start = rangeStart(range, today);
  return start === null ? [...points] : points.filter((p) => p.date >= start);
}

/** Oldest first; same-day workouts keep the order they were given. */
export function sortAscending(points: readonly HistoryPoint[]): HistoryPoint[] {
  return [...points].sort((a, b) => a.date.localeCompare(b.date));
}

const EPS = 0.0005;
const better = (a: number, b: number, convention: Convention) =>
  lowerIsBetter(convention) ? a < b - EPS : a > b + EPS;

export type Summary = {
  count: number;
  latest: HistoryPoint | null;
  previous: HistoryPoint | null;
  /** Latest versus the workout before it (the previous completed workout with this exercise) */
  change: Change | null;
  best: HistoryPoint | null;
};

/** `points` must be oldest-first. The personal best is the earliest workout that reached the best value. */
export function summarise(points: readonly HistoryPoint[], convention: Convention, unit: Unit): Summary {
  const latest = points.at(-1) ?? null;
  const previous = points.length > 1 ? points[points.length - 2] : null;
  let best: HistoryPoint | null = null;
  for (const p of points) if (!best || better(p.weightKg, best.weightKg, convention)) best = p;
  const change =
    latest && previous
      ? describeChange({ prevKg: previous.weightKg, curKg: latest.weightKg, unit, convention })
      : null;
  return { count: points.length, latest, previous, change, best };
}

/** true at index i when workout i beat EVERY earlier workout (the first workout is the baseline, not a record). */
export function markRecords(points: readonly HistoryPoint[], convention: Convention): boolean[] {
  let bestKg: number | null = null;
  return points.map((p) => {
    const isRecord = bestKg !== null && better(p.weightKg, bestKg, convention);
    if (bestKg === null || better(p.weightKg, bestKg, convention)) bestKg = p.weightKg;
    return isRecord;
  });
}

export type ChartPoint = {
  /** UTC midnight of the workout date, milliseconds (a real time axis, so gaps look like gaps) */
  t: number;
  /** weight shown in the chart's unit */
  value: number;
  date: string;
  /** what was typed, e.g. "100 lb" */
  entered: string;
  isBest: boolean;
  isLatest: boolean;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function toChartData(
  points: readonly HistoryPoint[],
  unit: Unit,
  bestSessionId: string | null,
): ChartPoint[] {
  return points.map((p, i) => ({
    t: parseDay(p.date) ?? 0,
    value: round2(fromKg(p.weightKg, unit)),
    date: p.date,
    entered: `${round2(p.weight)} ${p.unit}`,
    isBest: p.sessionId === bestSessionId,
    isLatest: i === points.length - 1,
  }));
}

/** Y range with breathing room above AND below, so the lowest weight is never clipped. Never below zero. */
export function yDomain(values: readonly number[]): [number, number] {
  if (values.length === 0) return [0, 10];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = max > min ? (max - min) * 0.2 : Math.max(2, max * 0.1);
  return [Math.max(0, Math.floor(min - pad)), Math.ceil(max + pad)];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-13" → "13 Dec 2026". Plain string work, so server and browser always agree. */
export function formatFullDay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? ""} ${m[1]}`.replace("  ", " ") : iso;
}

/** Up to `max` axis ticks, always real workout dates, always including the first and the last. */
export function pickTicks(times: readonly number[], max = 5): number[] {
  const uniq = [...new Set(times)];
  if (uniq.length <= max) return uniq;
  const out = new Set<number>();
  for (let i = 0; i < max; i++) out.add(uniq[Math.round((i * (uniq.length - 1)) / (max - 1))]);
  return [...out];
}
