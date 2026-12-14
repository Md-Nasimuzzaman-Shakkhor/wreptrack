"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/forms/fields";
import { defaultConvention, type Equipment } from "@/content/exercise-catalog";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { EquipmentDb, MuscleGroupDb } from "@/features/workouts/queries";
import { customExerciseEditSchema, customExerciseSchema, uuidSchema } from "@/features/workouts/schemas";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
const LIMIT = "54000";

async function db() {
  const user = await getUser();
  if (!user) redirect("/login");
  return { supabase: await createClient(), uid: user.id };
}

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) out[String(i.path[0])] ??= i.message;
  return out;
}

function refresh() {
  revalidatePath("/exercises", "layout");
  revalidatePath("/workout", "layout");
}

/** Create a private exercise. The weight convention is derived from the equipment (or "assisted"), never typed freely. */
export async function createCustomExercise(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, uid } = await db();
  const raw = {
    name: str(formData, "name"),
    muscle: str(formData, "muscle"),
    equipment: str(formData, "equipment"),
    assisted: formData.get("assisted") === "on",
    description: str(formData, "description"),
  };
  const values = {
    name: raw.name,
    muscle: raw.muscle,
    equipment: raw.equipment,
    description: raw.description,
    assisted: raw.assisted ? "on" : "",
  };
  const parsed = customExerciseSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error.issues), values };
  const d = parsed.data;
  const { data, error } = await supabase
    .from("exercises")
    .insert({
      name: d.name,
      muscle_group: d.muscle as MuscleGroupDb,
      equipment: d.equipment as EquipmentDb,
      tracking_convention: defaultConvention(d.equipment as Equipment, d.assisted),
      description: d.description,
      owner_id: uid,
    })
    .select("slug")
    .single();
  if (error || !data) {
    console.error("[exercises] create failed:", { code: error?.code });
    if (error?.code === "23505")
      return { ok: false, fieldErrors: { name: "You already have an exercise with this name." }, values };
    if (error?.code === LIMIT)
      return {
        ok: false,
        error: "You have reached the limit of 30 custom exercises. Delete one first.",
        values,
      };
    return { ok: false, error: "We couldn't save the exercise. Please try again.", values };
  }
  refresh();
  redirect(`/exercises/${data.slug}?created=1`);
}

/** Rename / re-describe one of MY exercises. Muscle, equipment and convention are locked on purpose. */
export async function updateCustomExercise(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, uid } = await db();
  const id = uuidSchema.safeParse(str(formData, "exerciseId"));
  const values = { name: str(formData, "name"), description: str(formData, "description") };
  const parsed = customExerciseEditSchema.safeParse(values);
  if (!id.success) return { ok: false, error: "We couldn't find that exercise.", values };
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error.issues), values };
  const { data, error } = await supabase
    .from("exercises")
    .update({ name: parsed.data.name, description: parsed.data.description })
    .eq("id", id.data)
    .eq("owner_id", uid)
    .select("id");
  if (error?.code === "23505")
    return { ok: false, fieldErrors: { name: "You already have an exercise with this name." }, values };
  if (error || !data || data.length === 0) {
    console.error("[exercises] update failed:", { code: error?.code });
    return { ok: false, error: "We couldn't save that. Please try again.", values };
  }
  refresh();
  return { ok: true, values };
}

/** Delete one of MY exercises. Routines that used it simply drop it; the shared catalogue cannot be deleted. */
export async function deleteCustomExercise(formData: FormData) {
  const { supabase, uid } = await db();
  const id = uuidSchema.safeParse(str(formData, "exerciseId"));
  if (!id.success) redirect("/exercises?error=failed");
  const { error } = await supabase.from("exercises").delete().eq("id", id.data).eq("owner_id", uid);
  if (error) {
    console.error("[exercises] delete failed:", { code: error.code });
    // 23503: weights are saved for it. History is never deleted silently, so the exercise stays.
    redirect(`/exercises?error=${error.code === "23503" ? "hasrecords" : "failed"}`);
  }
  refresh();
  redirect("/exercises?deleted=1");
}
