"use server";

import { redirect } from "next/navigation";
import { clearPendingReset } from "@/features/auth/pending-reset";
import { clearPendingSignup } from "@/features/auth/pending-signup";
import type { FormState } from "@/components/forms/fields";
import { createClient } from "@/lib/supabase/server";
import { deleteAccountSchema } from "./schemas";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

/**
 * Permanently deletes the signed-in member's account and everything attached to it.
 * 1. check the password again (a borrowed session must not be enough),
 * 2. remove the avatar files (Storage), 3. call delete_my_account() (database: cascades to all their data),
 * 4. sign out and show the goodbye page.
 */
export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user || !auth.user.email) redirect("/login");

  const parsed = deleteAccountSchema.safeParse({
    password: str(formData, "password"),
    confirm: str(formData, "confirm"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0] ?? "form")] ??= i.message;
    return { ok: false, fieldErrors };
  }

  const check = await supabase.auth.signInWithPassword({
    email: auth.user.email,
    password: parsed.data.password,
  });
  if (check.error) {
    return {
      ok: false,
      fieldErrors: {
        password:
          check.error.status === 429
            ? "Too many attempts. Wait a minute, then try again."
            : "That password is not correct.",
      },
    };
  }

  // avatar files first: if this fails the account is still intact and the person can simply try again
  const uid = auth.user.id;
  const files = await supabase.storage.from("avatars").list(uid, { limit: 100 });
  if (files.error)
    return {
      ok: false,
      error: "We couldn't delete your account right now. Nothing was changed. Please try again.",
    };
  if (files.data.length > 0) {
    const removed = await supabase.storage.from("avatars").remove(files.data.map((f) => `${uid}/${f.name}`));
    if (removed.error)
      return {
        ok: false,
        error: "We couldn't delete your account right now. Nothing was changed. Please try again.",
      };
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("[account] delete failed:", { code: error.code });
    return { ok: false, error: "We couldn't delete your account right now. Please try again." };
  }

  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined); // the user no longer exists; this clears the cookies
  await clearPendingSignup();
  await clearPendingReset();
  redirect("/account-deleted");
}
