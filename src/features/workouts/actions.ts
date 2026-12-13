"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/forms/fields";
import { DAY_PRESETS, presetToPayload, templatePayload } from "@/content/workout-templates";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  directionSchema,
  muscleGroupsSchema,
  sanitizeExerciseSearch,
  templateKeySchema,
  uuidSchema,
  workoutNameSchema,
} from "./schemas";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

async function db() {
  const user = await getUser();
  if (!user) redirect("/login");
  return { supabase: await createClient(), uid: user.id };
}

type DbError = { code?: string } | null;
const LIMIT = "54000";

/** Plain-language message for a failed save. Never shows database text to the user. */
function friendly(error: DbError, what: string): string {
  if (error?.code === LIMIT) return `You've reached the limit for ${what}. Remove one first.`;
  return "We couldn't save that. Please try again.";
}

function refresh() {
  revalidatePath("/workout", "layout");
}

const routinePath = (id: string) => `/workout/routines/${id}`;
const dayPath = (id: string) => `/workout/days/${id}`;

/** For button-style actions that have no form to show an error in: go back to the page with ?error=… */
function bounce(path: string, reason: "limit" | "failed", error: DbError): never {
  console.error("[workouts] action failed:", { code: error?.code });
  redirect(`${path}?error=${error?.code === LIMIT ? "limit" : reason}`);
}

// ───────────────────────────── routines ─────────────────────────────

export async function createRoutineFromTemplate(formData: FormData) {
  const { supabase } = await db();
  const key = templateKeySchema.safeParse(str(formData, "templateKey"));
  const payload = key.success ? templatePayload(key.data) : null;
  if (!key.success || !payload) redirect("/workout/routines?error=failed");
  const { data, error } = await supabase.rpc("create_split", {
    p_name: payload.name,
    p_template_key: key.data,
    p_days: payload.days,
  });
  if (error || !data) bounce("/workout/routines", "failed", error);
  refresh();
  redirect(routinePath(data));
}

export async function createCustomRoutine(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await db();
  const name = workoutNameSchema.safeParse(str(formData, "name"));
  if (!name.success)
    return {
      ok: false,
      fieldErrors: { name: name.error.issues[0]?.message ?? "Check the name." },
      values: { name: str(formData, "name") },
    };
  const { data, error } = await supabase.rpc("create_split", {
    p_name: name.data,
    p_template_key: "custom",
    p_days: [],
  });
  if (error || !data) return { ok: false, error: friendly(error, "routines"), values: { name: name.data } };
  refresh();
  redirect(routinePath(data));
}

export async function renameRoutine(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, uid } = await db();
  const id = uuidSchema.safeParse(str(formData, "splitId"));
  const name = workoutNameSchema.safeParse(str(formData, "name"));
  if (!id.success) return { ok: false, error: "That routine no longer exists." };
  if (!name.success)
    return {
      ok: false,
      fieldErrors: { name: name.error.issues[0]?.message ?? "Check the name." },
      values: { name: str(formData, "name") },
    };
  const { error } = await supabase
    .from("workout_splits")
    .update({ name: name.data })
    .eq("id", id.data)
    .eq("user_id", uid);
  if (error) return { ok: false, error: friendly(error, "routines"), values: { name: name.data } };
  refresh();
  return { ok: true, values: { name: name.data } };
}

export async function setActiveRoutine(formData: FormData) {
  const { supabase } = await db();
  const id = uuidSchema.safeParse(str(formData, "splitId"));
  if (!id.success) redirect("/workout/routines?error=failed");
  const { error } = await supabase.rpc("set_active_split", { p_split: id.data });
  if (error) bounce(routinePath(id.data), "failed", error);
  refresh();
  redirect(routinePath(id.data));
}

export async function deleteRoutine(formData: FormData) {
  const { supabase } = await db();
  const id = uuidSchema.safeParse(str(formData, "splitId"));
  if (!id.success) redirect("/workout/routines?error=failed");
  const { error } = await supabase.rpc("delete_split", { p_split: id.data });
  if (error) bounce(routinePath(id.data), "failed", error);
  refresh();
  redirect("/workout/routines");
}

// ───────────────────────────── days ─────────────────────────────

export async function addDayFromPreset(formData: FormData) {
  const { supabase, uid } = await db();
  const splitId = uuidSchema.safeParse(str(formData, "splitId"));
  const presetKey = str(formData, "presetKey");
  // hasOwn: a key like "constructor" must not match something inherited from Object.
  const preset = Object.hasOwn(DAY_PRESETS, presetKey) ? DAY_PRESETS[presetKey] : undefined;
  if (!splitId.success || !preset) redirect("/workout/routines?error=failed");
  const path = routinePath(splitId.data);
  const p = presetToPayload(preset);

  const { count } = await supabase
    .from("workout_days")
    .select("id", { count: "exact", head: true })
    .eq("split_id", splitId.data);
  const { data: day, error } = await supabase
    .from("workout_days")
    .insert({
      split_id: splitId.data,
      user_id: uid,
      name: p.name,
      muscle_groups: preset.muscles as never,
      position: count ?? 0,
    })
    .select("id")
    .single();
  if (error || !day) bounce(path, "failed", error);

  const { data: exercises } = await supabase
    .from("exercises")
    .select("id, slug")
    .in("slug", p.exercises)
    .is("owner_id", null);
  const order = new Map(p.exercises.map((s, i) => [s, i]));
  const rows = (exercises ?? [])
    .sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0))
    .map((e, i) => ({ day_id: day.id, user_id: uid, exercise_id: e.id, position: i }));
  if (rows.length > 0) {
    const { error: exError } = await supabase.from("workout_day_exercises").insert(rows);
    if (exError) {
      await supabase.from("workout_days").delete().eq("id", day.id); // all or nothing
      bounce(path, "failed", exError);
    }
  }
  refresh();
  redirect(path);
}

export async function addCustomDay(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, uid } = await db();
  const splitId = uuidSchema.safeParse(str(formData, "splitId"));
  const name = workoutNameSchema.safeParse(str(formData, "name"));
  const muscles = muscleGroupsSchema.safeParse(
    formData.getAll("muscles").filter((v) => typeof v === "string"),
  );
  if (!splitId.success) return { ok: false, error: "That routine no longer exists." };
  if (!name.success)
    return {
      ok: false,
      fieldErrors: { name: name.error.issues[0]?.message ?? "Check the name." },
      values: { name: str(formData, "name") },
    };
  if (!muscles.success)
    return { ok: false, error: "Pick muscle groups from the list.", values: { name: name.data } };
  const { count } = await supabase
    .from("workout_days")
    .select("id", { count: "exact", head: true })
    .eq("split_id", splitId.data);
  const { error } = await supabase.from("workout_days").insert({
    split_id: splitId.data,
    user_id: uid,
    name: name.data,
    muscle_groups: muscles.data as never,
    position: count ?? 0,
  });
  if (error) return { ok: false, error: friendly(error, "days in a routine"), values: { name: name.data } };
  refresh();
  return { ok: true };
}

export async function renameDay(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, uid } = await db();
  const id = uuidSchema.safeParse(str(formData, "dayId"));
  const name = workoutNameSchema.safeParse(str(formData, "name"));
  if (!id.success) return { ok: false, error: "That workout no longer exists." };
  if (!name.success)
    return {
      ok: false,
      fieldErrors: { name: name.error.issues[0]?.message ?? "Check the name." },
      values: { name: str(formData, "name") },
    };
  const { error } = await supabase
    .from("workout_days")
    .update({ name: name.data })
    .eq("id", id.data)
    .eq("user_id", uid);
  if (error) return { ok: false, error: friendly(error, "workouts"), values: { name: name.data } };
  refresh();
  return { ok: true, values: { name: name.data } };
}

export async function moveDay(formData: FormData) {
  const { supabase } = await db();
  const dayId = uuidSchema.safeParse(str(formData, "dayId"));
  const splitId = uuidSchema.safeParse(str(formData, "splitId"));
  const dir = directionSchema.safeParse(str(formData, "dir"));
  if (!dayId.success || !splitId.success || !dir.success) redirect("/workout/routines?error=failed");
  const { error } = await supabase.rpc("move_workout_day", { p_day: dayId.data, p_dir: dir.data });
  if (error) bounce(routinePath(splitId.data), "failed", error);
  refresh();
  redirect(routinePath(splitId.data));
}

export async function deleteDay(formData: FormData) {
  const { supabase, uid } = await db();
  const dayId = uuidSchema.safeParse(str(formData, "dayId"));
  const splitId = uuidSchema.safeParse(str(formData, "splitId"));
  if (!dayId.success || !splitId.success) redirect("/workout/routines?error=failed");
  const { error } = await supabase.from("workout_days").delete().eq("id", dayId.data).eq("user_id", uid);
  if (error) bounce(routinePath(splitId.data), "failed", error);
  refresh();
  redirect(routinePath(splitId.data));
}

// ───────────────────────────── exercises in a day ─────────────────────────────

/** Rebuilds the picker URL from validated parts only (never trusts a URL sent by the browser). */
function pickerPath(dayId: string, fd: FormData): string {
  const params = new URLSearchParams();
  const muscle = muscleGroupsSchema.safeParse([str(fd, "muscle")].filter(Boolean));
  if (muscle.success && muscle.data[0]) params.set("muscle", muscle.data[0]);
  const q = sanitizeExerciseSearch(str(fd, "q"));
  if (q) params.set("q", q);
  const qs = params.toString();
  return `${dayPath(dayId)}/add${qs ? `?${qs}` : ""}`;
}

export async function addExerciseToDay(formData: FormData) {
  const { supabase, uid } = await db();
  const dayId = uuidSchema.safeParse(str(formData, "dayId"));
  const exerciseId = uuidSchema.safeParse(str(formData, "exerciseId"));
  if (!dayId.success || !exerciseId.success) redirect("/workout/routines?error=failed");
  const back = pickerPath(dayId.data, formData);
  const { count } = await supabase
    .from("workout_day_exercises")
    .select("exercise_id", { count: "exact", head: true })
    .eq("day_id", dayId.data);
  const { error } = await supabase
    .from("workout_day_exercises")
    .insert({ day_id: dayId.data, user_id: uid, exercise_id: exerciseId.data, position: count ?? 0 });
  // 23505 = already in this day: treat as success so a double tap does nothing odd.
  if (error && error.code !== "23505") {
    console.error("[workouts] add exercise failed:", { code: error.code });
    const sep = back.includes("?") ? "&" : "?";
    redirect(`${back}${sep}error=${error.code === LIMIT ? "limit" : "failed"}`);
  }
  refresh();
  redirect(back);
}

export async function removeExerciseFromDay(formData: FormData) {
  const { supabase, uid } = await db();
  const dayId = uuidSchema.safeParse(str(formData, "dayId"));
  const exerciseId = uuidSchema.safeParse(str(formData, "exerciseId"));
  if (!dayId.success || !exerciseId.success) redirect("/workout/routines?error=failed");
  const { error } = await supabase
    .from("workout_day_exercises")
    .delete()
    .eq("day_id", dayId.data)
    .eq("exercise_id", exerciseId.data)
    .eq("user_id", uid);
  if (error) bounce(dayPath(dayId.data), "failed", error);
  refresh();
  redirect(dayPath(dayId.data));
}

export async function moveExercise(formData: FormData) {
  const { supabase } = await db();
  const dayId = uuidSchema.safeParse(str(formData, "dayId"));
  const exerciseId = uuidSchema.safeParse(str(formData, "exerciseId"));
  const dir = directionSchema.safeParse(str(formData, "dir"));
  if (!dayId.success || !exerciseId.success || !dir.success) redirect("/workout/routines?error=failed");
  const { error } = await supabase.rpc("move_day_exercise", {
    p_day: dayId.data,
    p_exercise: exerciseId.data,
    p_dir: dir.data,
  });
  if (error) bounce(dayPath(dayId.data), "failed", error);
  refresh();
  redirect(dayPath(dayId.data));
}
