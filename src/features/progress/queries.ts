import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ExerciseRow } from "@/features/workouts/queries";
import type { Unit } from "@/features/sessions/weight";
import type { HistoryPoint } from "./logic";

const EX = "id, slug, name, muscle_group, equipment, tracking_convention, illustration_path, owner_id";

/** The most workouts one exercise page loads (about 4 years at 5 a week). Older ones are not lost, just not drawn. */
export const MAX_HISTORY = 1000;

/**
 * Every COMPLETED workout of mine that has this exercise, oldest first: one real saved weight per workout.
 * Drafts and discarded workouts never appear. RLS limits this to my own rows.
 */
export async function getExerciseHistory(
  exerciseId: string,
): Promise<{ points: HistoryPoint[]; truncated: boolean }> {
  const supabase = await createClient();
  // sort and limit on the workout, filter on the record inside it: always the newest N, however long the history
  const { data } = await supabase
    .from("workout_sessions")
    .select("id, session_date, started_at, exercise_records!inner(weight, unit, weight_kg, exercise_id)")
    .eq("status", "completed")
    .eq("exercise_records.exercise_id", exerciseId)
    .order("session_date", { ascending: false })
    .order("started_at", { ascending: false })
    .limit(MAX_HISTORY);
  const rows = data ?? [];
  const points: HistoryPoint[] = [];
  for (const row of rows) {
    const rec = Array.isArray(row.exercise_records) ? row.exercise_records[0] : row.exercise_records;
    if (!rec) continue;
    points.push({
      sessionId: row.id,
      date: row.session_date,
      weight: Number(rec.weight),
      unit: rec.unit as Unit,
      weightKg: Number(rec.weight_kg),
    });
  }
  return { points: points.reverse(), truncated: rows.length >= MAX_HISTORY };
}

/**
 * Exercises I most recently finished, newest first, each once. Built only from completed workouts, so an
 * exercise appears here because a real weight was saved, never because it sits in a routine.
 */
export async function getRecentlyUsed(limit = 8): Promise<ExerciseRow[]> {
  const supabase = await createClient();
  const { data: sessions } = await supabase
    .from("workout_sessions")
    .select("session_date, started_at, exercise_records(exercise_id)")
    .eq("status", "completed")
    .order("session_date", { ascending: false })
    .order("started_at", { ascending: false })
    .limit(20);
  const ids: string[] = [];
  for (const s of sessions ?? []) {
    for (const r of s.exercise_records ?? []) if (!ids.includes(r.exercise_id)) ids.push(r.exercise_id);
    if (ids.length >= limit * 2) break;
  }
  if (ids.length === 0) return [];
  const { data } = await supabase.from("exercises").select(EX).in("id", ids).eq("is_active", true);
  const byId = new Map((data ?? []).map((e) => [e.id, e as ExerciseRow]));
  return ids
    .map((id) => byId.get(id))
    .filter((e): e is ExerciseRow => Boolean(e))
    .slice(0, limit);
}
