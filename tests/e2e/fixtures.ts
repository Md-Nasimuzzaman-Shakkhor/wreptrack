import { test as base, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

function env(): Record<string, string> {
  const fromFile: Record<string, string> = {};
  if (existsSync(".env.local")) {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const i = line.indexOf("=");
      if (i > 0 && !line.startsWith("#")) fromFile[line.slice(0, i)] = line.slice(i + 1);
    }
  }
  return { ...fromFile, ...(process.env as Record<string, string>) };
}

export function adminClient(): SupabaseClient {
  const e = env();
  if (!e.NEXT_PUBLIC_SUPABASE_URL || !e.SUPABASE_SERVICE_ROLE_KEY)
    throw new Error("E2E needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  return createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

/** A client that acts AS the member (publishable key + their own login), the way the app does. */
export async function memberClient(a: Account): Promise<SupabaseClient> {
  const e = env();
  const c = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
  const { error } = await c.auth.signInWithPassword({ email: a.email, password: a.password });
  if (error) throw new Error("could not sign in as member: " + error.message);
  return c;
}

/** The count as a signed-in member gets it from the database (the service key is not allowed to call it). */
export async function memberCountAs(a: Account): Promise<number> {
  const e = env();
  const c = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
  const { error: signInError } = await c.auth.signInWithPassword({ email: a.email, password: a.password });
  if (signInError) throw new Error("could not sign in for the count: " + signInError.message);
  const { data, error } = await c.rpc("verified_member_count");
  if (error || typeof data !== "number") throw new Error("count unavailable: " + error?.message);
  return data;
}

export type Account = { id: string; email: string; password: string; username: string; name: string };

/** A finished, test-flagged account (the member counter never counts these). */
export async function createAccount(label: string): Promise<Account> {
  const admin = adminClient();
  const tag = randomBytes(3).toString("hex");
  const a: Account = {
    id: "",
    email: `e2e-${label}-${tag}@wreptrack.test`,
    password: `Pw-${tag}-Zz9!`,
    username: `e2e_${label}_${tag}`,
    name: `E2E ${label} ${tag}`,
  };
  const { data, error } = await admin.auth.admin.createUser({
    email: a.email,
    password: a.password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error("could not create test user: " + error?.message);
  a.id = data.user.id;
  const up = await admin
    .from("profiles")
    .update({
      username: a.username,
      display_name: a.name,
      is_test_account: true,
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("id", a.id);
  if (up.error) throw new Error("could not finish test profile: " + up.error.message);
  return a;
}

export async function deleteAccount(a: Account) {
  await adminClient().auth.admin.deleteUser(a.id);
}

export async function loginAs(page: Page, a: Account) {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(a.email);
  await page.getByLabel(/password/i).fill(a.password);
  await page.getByRole("button", { name: /^log in$/i }).click();
  await page.waitForURL("**/home");
}

/** A draft workout today, made straight in the database (the UI path to it needs a routine first). */
export async function seedDraftSession(a: Account, title = "E2E workout") {
  const admin = adminClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await admin
    .from("workout_sessions")
    .insert({ user_id: a.id, title, session_date: today })
    .select("id")
    .single();
  if (error || !data) throw new Error("could not seed workout: " + error?.message);
  return data.id as string;
}

export async function exerciseId(slug: string): Promise<string> {
  const { data } = await adminClient()
    .from("exercises")
    .select("id")
    .eq("slug", slug)
    .is("owner_id", null)
    .single();
  return data!.id as string;
}

/** One account per test file, removed afterwards. */
export const test = base.extend<object, { account: Account }>({
  account: [
    async ({}, use) => {
      const a = await createAccount("main");
      await use(a);
      await deleteAccount(a);
    },
    { scope: "worker" },
  ],
});
export { expect };
