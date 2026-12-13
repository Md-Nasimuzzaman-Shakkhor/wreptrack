import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type MuscleGroupDb = Database["public"]["Enums"]["muscle_group"];
export type EquipmentDb = Database["public"]["Enums"]["equipment_type"];

export type ExerciseRow = {
  id: string;
  slug: string;
  name: string;
  muscle_group: MuscleGroupDb;
  equipment: EquipmentDb;
  tracking_convention: Database["public"]["Enums"]["tracking_convention"];
  illustration_path: string | null;
};
const EXERCISE_COLUMNS = "id, slug, name, muscle_group, equipment, tracking_convention, illustration_path";

/** All of my routines, oldest first, with how many days each has. */
export async function getMyRoutines() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workout_splits")
    .select("id, name, is_active, template_key, created_at, workout_days(count)")
    .order("created_at", { ascending: true });
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    isActive: r.is_active,
    dayCount: r.workout_days[0]?.count ?? 0,
  }));
}

export async function getRoutine(splitId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workout_splits")
    .select(
      "id, name, is_active, workout_days(id, name, muscle_groups, position, created_at, workout_day_exercises(count))",
    )
    .eq("id", splitId)
    .maybeSingle();
  if (!data) return null;
  const days = [...data.workout_days]
    .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at))
    .map((d) => ({
      id: d.id,
      name: d.name,
      muscles: d.muscle_groups,
      exerciseCount: d.workout_day_exercises[0]?.count ?? 0,
    }));
  return { id: data.id, name: data.name, isActive: data.is_active, days };
}

/** The days of my active routine (what the Workout page offers as "today's workout"). */
export async function getActiveRoutine() {
  const supabase = await createClient();
  const { data } = await supabase.from("workout_splits").select("id").eq("is_active", true).maybeSingle();
  return data ? getRoutine(data.id) : null;
}

export async function getDay(dayId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workout_days")
    .select(
      `id, name, muscle_groups, split_id, workout_splits(name),
       workout_day_exercises(position, created_at, exercises(${EXERCISE_COLUMNS}))`,
    )
    .eq("id", dayId)
    .maybeSingle();
  if (!data) return null;
  const split = Array.isArray(data.workout_splits) ? data.workout_splits[0] : data.workout_splits;
  const exercises = [...data.workout_day_exercises]
    .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at))
    .map((x) => (Array.isArray(x.exercises) ? x.exercises[0] : x.exercises))
    .filter((e): e is ExerciseRow => Boolean(e));
  return {
    id: data.id,
    name: data.name,
    muscles: data.muscle_groups,
    splitId: data.split_id,
    splitName: split?.name ?? "",
    exercises,
  };
}

/** Exercise picker: shared catalogue + my own custom exercises (RLS decides which I can see). */
export async function searchExercises(opts: { muscle?: MuscleGroupDb; q?: string; limit?: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("exercises")
    .select(EXERCISE_COLUMNS)
    .eq("is_active", true)
    .order("muscle_group")
    .order("name")
    .limit(opts.limit ?? 80);
  if (opts.muscle) query = query.eq("muscle_group", opts.muscle);
  if (opts.q) query = query.or(`name.ilike.%${opts.q}%,aliases.cs.{${opts.q.toLowerCase()}}`);
  const { data } = await query;
  return (data ?? []) as ExerciseRow[];
}

export async function getDayExerciseIds(dayId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data } = await supabase.from("workout_day_exercises").select("exercise_id").eq("day_id", dayId);
  return new Set((data ?? []).map((r) => r.exercise_id));
}
