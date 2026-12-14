import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ExerciseRow } from "@/features/workouts/queries";
import type { Unit } from "./weight";

export type SessionStatus = "draft" | "completed" | "cancelled";

export type SessionRecord = { id: string; weight: number; unit: Unit; weightKg: number };
export type SessionExercise = ExerciseRow & { record: SessionRecord | null };

export type SessionView = {
  id: string;
  title: string;
  status: SessionStatus;
  sessionDate: string;
  startedAt: string;
  completedAt: string | null;
  dayId: string | null;
  exercises: SessionExercise[];
};

export type PreviousRecord = { weight: number; unit: Unit; weightKg: number; sessionDate: string };

const EX = "id, slug, name, muscle_group, equipment, tracking_convention, illustration_path, owner_id";

/** The one open (draft) workout, if any. RLS limits this to my own sessions. */
export async function getOpenDraft() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workout_sessions")
    .select("id, title, session_date, workout_day_id")
    .eq("status", "draft")
    .maybeSingle();
  return data
    ? { id: data.id, title: data.title, sessionDate: data.session_date, dayId: data.workout_day_id }
    : null;
}

/** A session with its exercise list: the day's exercises in order, then any extra exercises I logged. */
export async function getSession(sessionId: string): Promise<SessionView | null> {
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("workout_sessions")
    .select("id, title, status, session_date, started_at, completed_at, workout_day_id")
    .eq("id", sessionId)
    .maybeSingle();
  if (!s) return null;

  const [{ data: records }, { data: dayRows }] = await Promise.all([
    supabase
      .from("exercise_records")
      .select(`id, weight, unit, weight_kg, created_at, exercise_id, exercises(${EX})`)
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true }),
    s.workout_day_id
      ? supabase
          .from("workout_day_exercises")
          .select(`position, exercises(${EX})`)
          .eq("day_id", s.workout_day_id)
          .order("position", { ascending: true })
      : Promise.resolve({ data: [] as { position: number; exercises: ExerciseRow | null }[] }),
  ]);

  const byExercise = new Map<string, SessionRecord>();
  for (const r of records ?? []) {
    byExercise.set(r.exercise_id, {
      id: r.id,
      weight: Number(r.weight),
      unit: r.unit,
      weightKg: Number(r.weight_kg),
    });
  }
  const list: SessionExercise[] = [];
  const seen = new Set<string>();
  for (const d of dayRows ?? []) {
    const e = d.exercises as ExerciseRow | null;
    if (!e || seen.has(e.id)) continue;
    seen.add(e.id);
    list.push({ ...e, record: byExercise.get(e.id) ?? null });
  }
  for (const r of records ?? []) {
    const e = r.exercises as ExerciseRow | null;
    if (!e || seen.has(e.id)) continue;
    seen.add(e.id);
    list.push({ ...e, record: byExercise.get(e.id) ?? null });
  }
  return {
    id: s.id,
    title: s.title,
    status: s.status,
    sessionDate: s.session_date,
    startedAt: s.started_at,
    completedAt: s.completed_at,
    dayId: s.workout_day_id,
    exercises: list,
  };
}

/** "Previous" = my most recent COMPLETED session before this one that contains this exercise. */
export async function getPreviousRecord(
  sessionId: string,
  exerciseId: string,
): Promise<PreviousRecord | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("previous_record", { p_session: sessionId, p_exercise: exerciseId });
  const r = data?.[0];
  if (!r) return null;
  return {
    weight: Number(r.out_weight),
    unit: r.out_unit,
    weightKg: Number(r.out_weight_kg),
    sessionDate: r.out_session_date,
  };
}

/** My most recent record for an exercise from a COMPLETED workout (drafts never count). */
export async function getLastCompletedRecord(exerciseId: string): Promise<PreviousRecord | null> {
  const supabase = await createClient();
  // sort and limit on the workout itself, filter on the record inside it: always the newest, however long the history
  const { data } = await supabase
    .from("workout_sessions")
    .select("session_date, started_at, exercise_records!inner(weight, unit, weight_kg, exercise_id)")
    .eq("status", "completed")
    .eq("exercise_records.exercise_id", exerciseId)
    .order("session_date", { ascending: false })
    .order("started_at", { ascending: false })
    .limit(1);
  const row = data?.[0];
  const rec = row
    ? Array.isArray(row.exercise_records)
      ? row.exercise_records[0]
      : row.exercise_records
    : null;
  if (!row || !rec) return null;
  return {
    weight: Number(rec.weight),
    unit: rec.unit,
    weightKg: Number(rec.weight_kg),
    sessionDate: row.session_date,
  };
}
