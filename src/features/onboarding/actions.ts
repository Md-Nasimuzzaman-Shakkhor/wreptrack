"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import type { FormState } from "@/components/forms/fields";
import { MAX_AVATAR_BYTES, sniffImage } from "@/lib/image-sniff";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { gymRequestSchema, preferencesSchema, privacySchema, uuidSchema } from "./schemas";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

async function requireUserId(): Promise<string> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user.id;
}

type Db = Awaited<ReturnType<typeof createClient>>;

/**
 * Put the signed-in user in exactly one gym. We update-or-insert instead of `upsert` on purpose:
 * `upsert` also rewrites `user_id`, and the database (rightly) lets members change only `gym_id`.
 */
async function setMyGym(supabase: Db, uid: string, gymId: string): Promise<boolean> {
  const updated = await supabase
    .from("gym_memberships")
    .update({ gym_id: gymId })
    .eq("user_id", uid)
    .select("user_id");
  if (updated.error) {
    console.error("[onboarding] gym update failed:", { code: updated.error.code });
    return false;
  }
  if (updated.data.length > 0) return true;
  const inserted = await supabase.from("gym_memberships").insert({ user_id: uid, gym_id: gymId });
  if (inserted.error) {
    console.error("[onboarding] gym insert failed:", { code: inserted.error.code });
    return false;
  }
  return true;
}

export async function joinGym(formData: FormData) {
  const uid = await requireUserId();
  const gymId = uuidSchema.safeParse(str(formData, "gymId"));
  if (!gymId.success) redirect("/onboarding/gym?error=invalid");
  const supabase = await createClient();
  if (!(await setMyGym(supabase, uid, gymId.data))) redirect("/onboarding/gym?error=join");
  redirect("/onboarding/photo");
}

export async function requestGym(_prev: FormState, formData: FormData): Promise<FormState> {
  const uid = await requireUserId();
  const raw = {
    name: str(formData, "name"),
    city: str(formData, "city"),
    area: str(formData, "area"),
    location: str(formData, "location"),
  };
  const parsed = gymRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, fieldErrors, values: raw };
  }
  const supabase = await createClient();
  const { data: gym, error } = await supabase
    .from("gyms")
    .insert({
      name: parsed.data.name,
      city: parsed.data.city,
      area: parsed.data.area ?? null,
      location_text: parsed.data.location ?? null,
      created_by: uid,
    })
    .select("id")
    .single();
  if (error || !gym) {
    if (error?.code === "23505")
      return {
        ok: false,
        error:
          "A gym with this name already exists in that city. Search for it above and join it. If it is not listed, it is still awaiting review: try joining a different gym for now.",
        values: raw,
      };
    if (error?.code === "54000")
      return {
        ok: false,
        error: "You already have gyms awaiting review. Join one of the listed gyms for now.",
        values: raw,
      };
    return { ok: false, error: "We couldn't submit the gym. Please try again.", values: raw };
  }
  if (!(await setMyGym(supabase, uid, gym.id)))
    return {
      ok: false,
      error: "The gym was submitted but joining it failed. Please try again.",
      values: raw,
    };
  redirect("/onboarding/photo");
}

/** Server-side avatar upload: size and real file type are verified here, never trusted from the browser. */
export async function uploadAvatar(_prev: FormState, formData: FormData): Promise<FormState> {
  const uid = await requireUserId();
  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a photo first." };
  if (file.size > MAX_AVATAR_BYTES) return { ok: false, error: "That photo is too large (max 2 MB)." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return { ok: false, error: "Use a JPG, PNG or WebP photo." };

  const supabase = await createClient();
  const path = `${uid}/${randomUUID()}.${kind.ext}`;
  const { error: upError } = await supabase.storage
    .from("avatars")
    .upload(path, bytes, { contentType: kind.mime, upsert: false });
  if (upError) return { ok: false, error: "Upload failed. Please try again." };

  const { data: before } = await supabase.from("profiles").select("avatar_path").eq("id", uid).maybeSingle();
  const { error: dbError } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", uid);
  if (dbError) {
    await supabase.storage.from("avatars").remove([path]);
    return { ok: false, error: "We couldn't save your photo. Please try again." };
  }
  if (before?.avatar_path && before.avatar_path !== path)
    await supabase.storage.from("avatars").remove([before.avatar_path]);
  revalidatePath("/", "layout");
  redirect("/onboarding/preferences");
}

export async function savePreferences(_prev: FormState, formData: FormData): Promise<FormState> {
  const uid = await requireUserId();
  const parsed = preferencesSchema.safeParse({
    weeklyTarget: str(formData, "weeklyTarget"),
    weightUnit: str(formData, "weightUnit"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your choices." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ weekly_target: parsed.data.weeklyTarget, weight_unit: parsed.data.weightUnit })
    .eq("id", uid);
  if (error) return { ok: false, error: "We couldn't save that. Please try again." };
  redirect("/onboarding/privacy");
}

export async function finishOnboarding(_prev: FormState, formData: FormData): Promise<FormState> {
  const uid = await requireUserId();
  const parsed = privacySchema.safeParse({
    activityVisibility: str(formData, "activityVisibility"),
    weightsVisibility: str(formData, "weightsVisibility"),
    chartsVisibility: str(formData, "chartsVisibility"),
    gymDiscoverable: formData.get("gymDiscoverable") === "on",
    phoneDiscoverable: formData.get("phoneDiscoverable") === "on",
  });
  if (!parsed.success) return { ok: false, error: "Check your privacy choices." };

  const supabase = await createClient();
  const p = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({
      activity_visibility: p.activityVisibility,
      weights_visibility: p.weightsVisibility,
      charts_visibility: p.chartsVisibility,
      gym_discoverable: p.gymDiscoverable,
      phone_discoverable: p.phoneDiscoverable,
    })
    .eq("id", uid);
  if (error) return { ok: false, error: "We couldn't save your privacy settings. Please try again." };

  const { error: finishError } = await supabase.rpc("complete_onboarding");
  if (finishError) return { ok: false, error: "A required step is missing. Go back and finish every step." };
  revalidatePath("/", "layout");
  redirect("/home");
}
