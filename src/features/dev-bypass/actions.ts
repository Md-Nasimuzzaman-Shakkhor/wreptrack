"use server";
// DEV-BYPASS — temporary testing aid (see guard.ts for how to remove it).

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { FormState } from "@/components/forms/fields";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isDevBypassEnabled, isLocalHost } from "./guard";

// Fictional 555-01xx numbers and a reserved .test domain: they can never belong to a real person.
const TESTERS = {
  "1": {
    email: "dev-tester-1@wreptrack.test",
    phone: "+15555550101",
    username: "dev_tester_1",
    name: "Dev Tester One",
  },
  "2": {
    email: "dev-tester-2@wreptrack.test",
    phone: "+15555550102",
    username: "dev_tester_2",
    name: "Dev Tester Two",
  },
} as const;

export async function devLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  // Two independent locks: the environment guard AND the request must come from this computer.
  if (!isDevBypassEnabled()) notFound();
  if (!isLocalHost((await headers()).get("host"))) notFound();

  const who = formData.get("who") === "2" ? "2" : "1";
  const t = TESTERS[who];
  // A fresh random password every time: no permanent known password exists for these accounts.
  const password = `${randomBytes(24).toString("base64url")}aA1`;

  const admin = createAdminClient();
  let userId: string | undefined;
  let createdNow = false;

  const created = await admin.auth.admin.createUser({
    email: t.email,
    password,
    email_confirm: true,
    phone: t.phone,
    phone_confirm: true,
  });
  if (created.data.user) {
    userId = created.data.user.id;
    createdNow = true;
  } else {
    // Already exists from an earlier session: find it and just rotate the password.
    const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
    userId = list?.users.find((u) => u.email === t.email)?.id;
    if (!userId) {
      console.error("[dev-bypass] createUser failed:", {
        code: created.error?.code,
        status: created.error?.status,
      });
      return {
        ok: false,
        error: `Dev login could not create the test user (${created.error?.code ?? "unknown"}).`,
      };
    }
    const { error } = await admin.auth.admin.updateUserById(userId, {
      password,
      phone: t.phone,
      phone_confirm: true,
      email_confirm: true,
    });
    if (error)
      return { ok: false, error: `Dev login could not update the test user (${error.code ?? "unknown"}).` };
  }

  // Test accounts are flagged so they are never counted in the public member counter.
  const { error: profileError } = await admin
    .from("profiles")
    .update({ username: t.username, display_name: t.name, is_test_account: true })
    .eq("id", userId);
  if (profileError) {
    // Never leave behind a brand-new account that is not flagged as a test account.
    if (createdNow) await admin.auth.admin.deleteUser(userId);
    return {
      ok: false,
      error: `Dev login could not prepare the test profile (${profileError.code ?? "unknown"}).`,
    };
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: t.email, password });
  if (signInError)
    return { ok: false, error: `Dev login sign-in failed (${signInError.code ?? "unknown"}).` };

  redirect("/home");
}
