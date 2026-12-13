"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/forms/fields";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { gymRequestSchema, uuidSchema } from "@/features/onboarding/schemas";
import { setMyGym } from "./membership";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

async function requireUserId(): Promise<string> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user.id;
}

/** Switch to (or join) a gym from the directory. */
export async function changeGym(formData: FormData) {
  const uid = await requireUserId();
  const gymId = uuidSchema.safeParse(str(formData, "gymId"));
  if (!gymId.success) redirect("/gyms?error=invalid");
  const supabase = await createClient();
  if (!(await setMyGym(supabase, uid, gymId.data))) redirect(`/gyms/${gymId.data}?error=join`);
  revalidatePath("/", "layout");
  redirect(`/gyms/${gymId.data}?joined=1`);
}

/** Ask for a new gym to be listed. It starts as "pending" (only you see it) until an administrator verifies it. */
export async function requestNewGym(_prev: FormState, formData: FormData): Promise<FormState> {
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
          "A gym with this name already exists in that city. Search for it above and open it. If you can't find it, it is still awaiting review.",
        values: raw,
      };
    if (error?.code === "54000")
      return {
        ok: false,
        error: "You already have gyms awaiting review. Wait for one to be verified, or use a listed gym.",
        values: raw,
      };
    return { ok: false, error: "We couldn't submit the gym. Please try again.", values: raw };
  }
  if (!(await setMyGym(supabase, uid, gym.id)))
    return {
      ok: false,
      error: "The gym was submitted but joining it failed. Open it from the list to join.",
      values: raw,
    };
  revalidatePath("/", "layout");
  redirect(`/gyms/${gym.id}?joined=1`);
}
