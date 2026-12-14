// Pure logic for the monthly progress report. Nothing here touches the database: it turns real completed workouts and
// real records (with their "previous" and "best before" weights, supplied by records_between) into the report numbers.
import { addDays, addMonths, consistencyPercent, monthKey, weekStart } from "@/features/home/dates";
import { isNewBest, type RecentRow } from "@/features/home/progress";
import { describeChange, lowerIsBetter, type Change } from "@/features/sessions/weight";

export type ReportSession = { id: string; date: string; title: string; exercises: number };

export const FIRST_REPORT_MONTH = "2020-01";

/** Reads ?month=YYYY-MM. Anything invalid, in the future, or before 2020 falls back to the current month. */
export function parseMonthParam(raw: string | undefined, today: string): string {
  const current = monthKey(today);
  if (!raw || !/^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) return current;
  if (raw > current || raw < FIRST_REPORT_MONTH) return current;
  return raw;
}

export const firstOfMonth = (key: string) => `${key}-01`;
export const lastOfMonth = (key: string) => addDays(`${addMonths(key, 1)}-01`, -1);

/** Dates to fetch workouts for: whole Monday–Sunday weeks that touch the month, so edge weeks count fully. */
export function sessionRange(key: string): { from: string; to: string } {
  return { from: weekStart(firstOfMonth(key)), to: addDays(weekStart(lastOfMonth(key)), 6) };
}

export type WeekRow = {
  start: string; // Monday
  end: string; // Sunday
  count: number; // completed workouts that week (the whole week, even days outside the month)
  percent: number; // min(count / target, 1) × 100
  metTarget: boolean;
  /** "finished" = the week is over; "current" = still running, so it is shown but never averaged. */
  state: "finished" | "current";
};

/** Weeks of the month that have started. Future weeks are left out: they would only ever show a fake 0. */
export function buildWeeks(dates: readonly string[], key: string, today: string, target: number): WeekRow[] {
  const last = lastOfMonth(key);
  const weeks: WeekRow[] = [];
  for (let start = weekStart(firstOfMonth(key)); start <= last; start = addDays(start, 7)) {
    if (start > today) break;
    const end = addDays(start, 6);
    const count = dates.filter((d) => d >= start && d <= end).length;
    weeks.push({
      start,
      end,
      count,
      percent: consistencyPercent(count, target),
      metTarget: target >= 1 && count >= target,
      state: end < today ? "finished" : "current",
    });
  }
  return weeks;
}

/** Average of the FINISHED weeks only, or null when none has finished yet (so we never show a made-up figure). */
export function weekSummary(weeks: readonly WeekRow[]): {
  average: number | null;
  onTarget: number;
  finished: number;
} {
  const done = weeks.filter((w) => w.state === "finished");
  return {
    average: done.length ? Math.round(done.reduce((sum, w) => sum + w.percent, 0) / done.length) : null,
    onTarget: done.filter((w) => w.metTarget).length,
    finished: done.length,
  };
}

/** The workout name done most often this month. Ties go to the one done most recently. */
export function mostFrequentWorkout(
  sessions: readonly ReportSession[],
): { title: string; count: number } | null {
  const groups = new Map<string, { title: string; count: number; latest: string }>();
  for (const s of sessions) {
    const k = s.title.trim().toLowerCase();
    const g = groups.get(k);
    if (!g) groups.set(k, { title: s.title.trim(), count: 1, latest: s.date });
    else {
      g.count += 1;
      if (s.date >= g.latest) {
        g.latest = s.date;
        g.title = s.title.trim();
      }
    }
  }
  let best: { title: string; count: number; latest: string } | null = null;
  for (const g of groups.values()) {
    if (!best || g.count > best.count || (g.count === best.count && g.latest > best.latest)) best = g;
  }
  return best ? { title: best.title, count: best.count } : null;
}

export type ExerciseStatus = "improved" | "unchanged" | "reduced" | "new";

export type ExerciseSummary = {
  exerciseId: string;
  slug: string;
  name: string;
  muscle: string;
  /** workouts this month that included the exercise */
  count: number;
  /** weight at the start: the last weight BEFORE this month (null = first time ever) */
  startKg: number | null;
  last: RecentRow; // the last record of the month
  best: RecentRow; // the best record of the month (lowest assistance for assisted exercises)
  /** last record of the month compared with the last one before the month. null when it is new. */
  change: Change | null;
  status: ExerciseStatus;
};

/**
 * One line per exercise done this month. `rows` must be NEWEST FIRST (the order records_between returns them).
 * "Improved / unchanged / reduced" is about performance: an assisted exercise with LESS assistance is improved.
 * A lower weight is never hidden: it is counted as reduced and shown with its exact difference.
 */
export function exerciseSummaries(rows: readonly RecentRow[]): ExerciseSummary[] {
  const groups = new Map<string, RecentRow[]>();
  for (const r of [...rows].reverse()) groups.set(r.exerciseId, [...(groups.get(r.exerciseId) ?? []), r]); // oldest → newest

  const out: ExerciseSummary[] = [];
  for (const recs of groups.values()) {
    const first = recs[0];
    const last = recs[recs.length - 1];
    const better = (a: RecentRow, b: RecentRow) =>
      lowerIsBetter(a.convention) ? a.weightKg < b.weightKg : a.weightKg > b.weightKg;
    const best = recs.reduce((acc, r) => (better(r, acc) ? r : acc), first); // ties keep the earliest
    const startKg = first.previousKg;
    const change =
      startKg === null
        ? null
        : describeChange({
            prevKg: startKg,
            curKg: last.weightKg,
            unit: last.unit,
            convention: last.convention,
          });
    const status: ExerciseStatus =
      change === null
        ? "new"
        : change.better === true
          ? "improved"
          : change.better === false
            ? "reduced"
            : "unchanged";
    out.push({
      exerciseId: first.exerciseId,
      slug: first.slug,
      name: first.name,
      muscle: first.muscle,
      count: recs.length,
      startKg,
      last,
      best,
      change,
      status,
    });
  }
  return out.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function statusCounts(list: readonly ExerciseSummary[]): Record<ExerciseStatus, number> {
  const c: Record<ExerciseStatus, number> = { improved: 0, unchanged: 0, reduced: 0, new: 0 };
  for (const s of list) c[s.status] += 1;
  return c;
}

export type CountComparison = { symbol: "▲" | "▼" | "="; text: string };

/**
 * Compares this month's completed workouts with the month before. `previous` is null when it could not be loaded
 * or the month before the first possible report month: then there is NO comparison (never a made-up "0 before").
 */
export function compareWithLast(
  current: number,
  previous: number | null,
  previousLabel: string,
): CountComparison | null {
  if (previous === null) return null;
  const diff = current - previous;
  if (diff === 0) return { symbol: "=", text: `Same as ${previousLabel}` };
  const n = Math.abs(diff);
  return diff > 0
    ? { symbol: "▲", text: `${n} more than ${previousLabel}` }
    : { symbol: "▼", text: `${n} fewer than ${previousLabel}` };
}

export type MonthReport = {
  month: string;
  workouts: number;
  trainingDays: number;
  weeks: WeekRow[];
  averageConsistency: number | null;
  weeksOnTarget: number;
  finishedWeeks: number;
  mostFrequent: { title: string; count: number } | null;
  exercises: ExerciseSummary[];
  counts: Record<ExerciseStatus, number>;
  records: RecentRow[]; // new personal bests of the month, newest first
  sessions: ReportSession[]; // this month's completed workouts, newest first
};

export function buildMonthReport(input: {
  month: string;
  today: string;
  target: number;
  /** completed workouts from sessionRange(month), any order */
  sessions: readonly ReportSession[];
  /** records dated inside the month, newest first */
  rows: readonly RecentRow[];
}): MonthReport {
  const { month, today, target } = input;
  const inMonth = input.sessions
    .filter((s) => monthKey(s.date) === month)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const weeks = buildWeeks(
    input.sessions.map((s) => s.date),
    month,
    today,
    target,
  );
  const ws = weekSummary(weeks);
  const exercises = exerciseSummaries(input.rows);
  return {
    month,
    workouts: inMonth.length,
    trainingDays: new Set(inMonth.map((s) => s.date)).size,
    weeks,
    averageConsistency: ws.average,
    weeksOnTarget: ws.onTarget,
    finishedWeeks: ws.finished,
    mostFrequent: mostFrequentWorkout(inMonth),
    exercises,
    counts: statusCounts(exercises),
    records: input.rows.filter(isNewBest),
    sessions: inMonth,
  };
}
