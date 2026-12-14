// Pure logic for the Home dashboard's "latest progression" and "recent personal records".
// The database (recent_progress) supplies, for every recent record, the weight in the workout before it and the best
// weight in any earlier workout. Everything else is decided here, in kilograms, so kg and lb workouts compare fairly.
import {
  describeChange,
  lowerIsBetter,
  type Change,
  type Convention,
  type Unit,
} from "@/features/sessions/weight";

export type RecentRow = {
  sessionId: string;
  sessionDate: string; // YYYY-MM-DD
  exerciseId: string;
  slug: string;
  name: string;
  muscle: string;
  art: string | null;
  convention: Convention;
  weight: number;
  unit: Unit;
  weightKg: number;
  previousKg: number | null; // same exercise, the workout before this one (null = first time)
  priorBestKg: number | null; // best before this workout (highest; lowest assistance for assisted exercises)
};

const EPS = 0.0005; // weight_kg is stored to 3 decimals

/** A new personal best strictly beats every earlier workout. The first time you do an exercise is a baseline, not a record. */
export function isNewBest(r: RecentRow): boolean {
  if (r.priorBestKg === null) return false;
  return lowerIsBetter(r.convention) ? r.weightKg < r.priorBestKg - EPS : r.weightKg > r.priorBestKg + EPS;
}

/** Newest first, as the rows arrive. */
export function recentRecords(rows: readonly RecentRow[], limit = 5): RecentRow[] {
  return rows.filter(isNewBest).slice(0, Math.max(0, limit));
}

export type ProgressItem = {
  row: RecentRow;
  /** null = the first time this exercise was recorded, so there is nothing to compare with. */
  change: Change | null;
};

/** The exercises of my most recent completed workout, each compared with the workout before it. */
export function latestProgression(
  rows: readonly RecentRow[],
  limit = 6,
): { sessionId: string; sessionDate: string; items: ProgressItem[]; hidden: number } | null {
  const first = rows[0];
  if (!first) return null;
  const same = rows.filter((r) => r.sessionId === first.sessionId);
  const items = same.slice(0, Math.max(0, limit)).map((row) => ({
    row,
    change:
      row.previousKg === null
        ? null
        : describeChange({
            prevKg: row.previousKg,
            curKg: row.weightKg,
            unit: row.unit,
            convention: row.convention,
          }),
  }));
  return {
    sessionId: first.sessionId,
    sessionDate: first.sessionDate,
    items,
    hidden: same.length - items.length,
  };
}
