"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getOpenDraft, getPreviousRecord } from "./queries";
import { localDateSchema, slugParamSchema, unitSchema, uuidSchema } from "./schemas";
import { describeChange, parseWeight, type Change, type Convention, type Unit } from "./weight";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

async function db() {
  const user = await getUser();
  if (!user) redirect("/login");
  return { supabase: await createClient(), uid: user.id };
}

type DbError = { code?: string } | null;
const LIMIT = "54000";
const CHECK = "23514"; // "log at least one exercise first" / "a finished workout needs at least one exercise"
const STATE = "55000"; // session already finished or cancelled

function refresh() {
  revalidatePath("/workout", "layout");
  revalidatePath("/exercises", "layout");
}

const sessionPath = (id: string) => `/workout/session/${id}`;

function bounce(path: string, code: string, error: DbError): never {
  console.error("[sessions] action failed:", { code: error?.code });
  redirect(`${path}?error=${code}`);
}

// ───────────────────────────── start / resume ─────────────────────────────

export async function startWorkout(formData: FormData) {
  const { supabase, uid } = await db();
  const dayId = uuidSchema.safeParse(str(formData, "dayId"));
  if (!dayId.success) redirect("/workout?error=failed");
  const dayPath = `/workout/days/${dayId.data}`;

  const draft = await getOpenDraft();
  if (draft) {
    if (draft.dayId === dayId.data) redirect(sessionPath(draft.id));
    redirect(`${dayPath}?error=draft`);
  }

  const local = localDateSchema.safeParse(str(formData, "localDate"));
  const sessionDate = local.success ? local.data : new Date().toISOString().slice(0, 10);

  // the title is copied from the day by the database; the placeholder is only there to satisfy the type
  const { data, error } = await supabase
    .from("workout_sessions")
    .insert({ user_id: uid, workout_day_id: dayId.data, title: "Workout", session_date: sessionDate })
    .select("id")
    .single();
  if (error || !data) {
    if (error?.code === "23505") {
      // another tab started one a moment ago: use it
      const again = await getOpenDraft();
      if (again) redirect(sessionPath(again.id));
    }
    bounce(dayPath, error?.code === LIMIT ? "sessionlimit" : "failed", error);
  }
  refresh();
  redirect(sessionPath(data.id));
}

// ───────────────────────────── save a weight ─────────────────────────────

export type SaveResult = {
  kind: "created" | "raised" | "kept";
  weight: number;
  unit: Unit;
  enteredWeight: number;
  enteredUnit: Unit;
  previous: { weight: number; unit: Unit; sessionDate: string } | null;
  change: Change | null;
};

export type SaveState = {
  ok: boolean;
  error?: string;
  result?: SaveResult;
  /** what the person typed, so a failed save never loses it */
  values?: { weight: string; unit: Unit };
};

export async function saveWeight(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const { supabase } = await db();
  const typed = str(formData, "weight");
  const unit = unitSchema.safeParse(str(formData, "unit"));
  const values = { weight: typed, unit: unit.success ? unit.data : ("kg" as Unit) };
  const sessionId = uuidSchema.safeParse(str(formData, "sessionId"));
  const exerciseId = uuidSchema.safeParse(str(formData, "exerciseId"));
  if (!sessionId.success || !exerciseId.success || !unit.success)
    return { ok: false, error: "We couldn't save that. Please try again.", values };
  const weight = parseWeight(typed);
  if (weight === null)
    return { ok: false, error: "Enter a weight like 55 or 47.5 (up to 2000, two decimals at most).", values };

  const { data, error } = await supabase.rpc("save_exercise_record", {
    p_session: sessionId.data,
    p_exercise: exerciseId.data,
    p_weight: weight,
    p_unit: unit.data,
  });
  const saved = data?.[0];
  if (error || !saved) {
    console.error("[sessions] save failed:", { code: error?.code });
    if (error?.code === CHECK)
      return { ok: false, error: "This exercise needs a weight above zero.", values };
    if (error?.code === STATE)
      return {
        ok: false,
        error: "This workout is finished, so new weights can't be added. Use “Correct this record”.",
        values,
      };
    if (error?.code === LIMIT)
      return { ok: false, error: "That workout already has the maximum number of exercises.", values };
    return { ok: false, error: "We couldn't save that. Please try again.", values };
  }

  const [{ data: ex }, previous] = await Promise.all([
    supabase.from("exercises").select("tracking_convention").eq("id", exerciseId.data).maybeSingle(),
    getPreviousRecord(sessionId.data, exerciseId.data),
  ]);
  const convention = (ex?.tracking_convention ?? null) as Convention | null;
  const savedUnit = saved.out_unit as Unit;
  const change =
    previous && convention
      ? describeChange({
          prevKg: previous.weightKg,
          curKg: Number(saved.out_weight_kg),
          unit: savedUnit,
          convention,
        })
      : null;
  refresh();
  return {
    ok: true,
    result: {
      kind: saved.out_result as SaveResult["kind"],
      weight: Number(saved.out_weight),
      unit: savedUnit,
      enteredWeight: weight,
      enteredUnit: unit.data,
      previous: previous
        ? { weight: previous.weight, unit: previous.unit, sessionDate: previous.sessionDate }
        : null,
      change,
    },
    values: { weight: typed, unit: unit.data },
  };
}

// ───────────────────────────── correct / delete a record ─────────────────────────────

export type CorrectState = { ok: boolean; message?: string; error?: string };

/** An exact correction (unlike "save", it may LOWER a weight): for typos. Works on open and finished workouts. */
export async function correctWeight(_prev: CorrectState, formData: FormData): Promise<CorrectState> {
  const { supabase } = await db();
  const recordId = uuidSchema.safeParse(str(formData, "recordId"));
  const unit = unitSchema.safeParse(str(formData, "unit"));
  const weight = parseWeight(str(formData, "weight"));
  if (!recordId.success || !unit.success)
    return { ok: false, error: "We couldn't save that. Please try again." };
  if (weight === null) return { ok: false, error: "Enter a weight like 55 or 47.5." };
  const { data, error } = await supabase
    .from("exercise_records")
    .update({ weight, unit: unit.data })
    .eq("id", recordId.data)
    .select("id");
  if (error || !data?.length) {
    console.error("[sessions] correct failed:", { code: error?.code });
    if (error?.code === CHECK) return { ok: false, error: "This exercise needs a weight above zero." };
    return { ok: false, error: "We couldn't change that. Please try again." };
  }
  refresh();
  return { ok: true, message: `Corrected to ${weight} ${unit.data}.` };
}

export async function deleteRecord(formData: FormData) {
  const { supabase } = await db();
  const recordId = uuidSchema.safeParse(str(formData, "recordId"));
  const sessionId = uuidSchema.safeParse(str(formData, "sessionId"));
  const slug = slugParamSchema.safeParse(str(formData, "slug"));
  if (!recordId.success || !sessionId.success || !slug.success) redirect("/workout?error=failed");
  const back = `${sessionPath(sessionId.data)}/${slug.data}`;
  const { error } = await supabase.from("exercise_records").delete().eq("id", recordId.data);
  if (error) bounce(back, error.code === CHECK ? "lastrecord" : "failed", error);
  refresh();
  redirect(`${sessionPath(sessionId.data)}?removed=1`);
}

// ───────────────────────────── finish / discard ─────────────────────────────

export async function completeWorkout(formData: FormData) {
  const { supabase } = await db();
  const sessionId = uuidSchema.safeParse(str(formData, "sessionId"));
  if (!sessionId.success) redirect("/workout?error=failed");
  const path = sessionPath(sessionId.data);
  const { data, error } = await supabase
    .from("workout_sessions")
    .update({ status: "completed" })
    .eq("id", sessionId.data)
    .eq("status", "draft")
    .select("id");
  if (error)
    bounce(path, error.code === CHECK ? "empty" : error.code === STATE ? "finished" : "failed", error);
  if (!data?.length) redirect(path);
  refresh();
  redirect(`${path}?completed=1`);
}

export async function discardWorkout(formData: FormData) {
  const { supabase } = await db();
  const sessionId = uuidSchema.safeParse(str(formData, "sessionId"));
  if (!sessionId.success) redirect("/workout?error=failed");
  const { error } = await supabase
    .from("workout_sessions")
    .update({ status: "cancelled" })
    .eq("id", sessionId.data)
    .eq("status", "draft");
  if (error) bounce(sessionPath(sessionId.data), "failed", error);
  refresh();
  redirect("/workout?discarded=1");
}
