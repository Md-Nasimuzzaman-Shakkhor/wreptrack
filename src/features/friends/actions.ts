"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/forms/fields";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { safeReturnPath, withResult } from "./logic";
import { answerSchema, privacySettingsSchema, uuidSchema } from "./schemas";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

async function db() {
  const user = await getUser();
  if (!user) redirect("/login");
  return { supabase: await createClient(), uid: user.id };
}

const refresh = () => revalidatePath("/friends", "layout");

type Result = { key: "notice" | "error"; code: string };
const SEND: Record<string, Result> = {
  sent: { key: "notice", code: "sent" },
  accepted: { key: "notice", code: "accepted" },
  already_sent: { key: "notice", code: "already_sent" },
  already_friends: { key: "notice", code: "already_friends" },
  limit: { key: "error", code: "limit" },
  not_found: { key: "error", code: "notfound" },
};

/** Ask someone to be friends. If they had already asked me, this accepts. Sends the person back with a result. */
export async function sendFriendRequest(formData: FormData) {
  const { supabase } = await db();
  const back = safeReturnPath(str(formData, "returnTo"));
  const id = uuidSchema.safeParse(str(formData, "userId"));
  if (!id.success) redirect(withResult(back, "error", "failed"));
  const { data, error } = await supabase.rpc("send_friend_request", { p_user: id.data });
  if (error) {
    console.error("[friends] send failed:", { code: error.code });
    redirect(withResult(back, "error", "failed"));
  }
  const r = SEND[data ?? ""] ?? { key: "error" as const, code: "failed" };
  refresh();
  redirect(withResult(back, r.key, r.code));
}

/** Only the person who was asked can answer (the database checks this again). */
export async function respondToRequest(formData: FormData) {
  const { supabase } = await db();
  const back = safeReturnPath(str(formData, "returnTo"));
  const id = uuidSchema.safeParse(str(formData, "requestId"));
  const answer = answerSchema.safeParse(str(formData, "answer"));
  if (!id.success || !answer.success) redirect(withResult(back, "error", "failed"));
  const { data, error } = await supabase.rpc("respond_friend_request", {
    p_request: id.data,
    p_accept: answer.data === "accept",
  });
  if (error) {
    console.error("[friends] respond failed:", { code: error.code });
    redirect(withResult(back, "error", "failed"));
  }
  refresh();
  if (data === "accepted") redirect(withResult(back, "notice", "accepted"));
  if (data === "declined") redirect(withResult(back, "notice", "declined"));
  redirect(withResult(back, "error", data === "limit" ? "limit" : "gone"));
}

/** Cancel a request I sent, turn one down, or stop being friends. Either person may do it. */
export async function removeFriend(formData: FormData) {
  const { supabase } = await db();
  const back = safeReturnPath(str(formData, "returnTo"));
  const id = uuidSchema.safeParse(str(formData, "userId"));
  if (!id.success) redirect(withResult(back, "error", "failed"));
  const { data, error } = await supabase.rpc("remove_friendship", { p_other: id.data });
  if (error) {
    console.error("[friends] remove failed:", { code: error.code });
    redirect(withResult(back, "error", "failed"));
  }
  refresh();
  redirect(withResult(back, data ? "notice" : "error", data ? "removed" : "gone"));
}

/** Who may see what. Written straight to my own profile (the database only lets me change these columns). */
export async function savePrivacy(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, uid } = await db();
  const parsed = privacySettingsSchema.safeParse({
    profileVisibility: str(formData, "profileVisibility"),
    activityVisibility: str(formData, "activityVisibility"),
    weightsVisibility: str(formData, "weightsVisibility"),
    chartsVisibility: str(formData, "chartsVisibility"),
    gymDiscoverable: formData.get("gymDiscoverable") === "on",
  });
  if (!parsed.success) return { ok: false, error: "Check your privacy choices." };
  const v = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({
      profile_visibility: v.profileVisibility,
      activity_visibility: v.activityVisibility,
      weights_visibility: v.weightsVisibility,
      charts_visibility: v.chartsVisibility,
      gym_discoverable: v.gymDiscoverable,
    })
    .eq("id", uid);
  if (error) {
    console.error("[friends] privacy save failed:", { code: error.code });
    return { ok: false, error: "We couldn't save your privacy settings. Please try again." };
  }
  refresh();
  revalidatePath("/profile", "layout");
  return { ok: true };
}
