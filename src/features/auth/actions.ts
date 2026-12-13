"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/forms/fields";
import { clearPendingSignup, getPendingSignup, setPendingSignup } from "./pending-signup";
import { otpSchema, parseLogin, parseRegister, setPasswordSchema } from "./schemas";

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? "form");
    out[key] ??= i.message;
  }
  return out;
}

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

/** Step 1 — validate details, send the SMS code. */
export async function startRegistration(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    displayName: str(formData, "displayName"),
    username: str(formData, "username"),
    country: str(formData, "country"),
    phone: str(formData, "phone"),
  };
  const parsed = parseRegister(raw);
  const values = {
    displayName: raw.displayName,
    username: raw.username,
    phone: raw.phone,
    country: raw.country,
  };
  if (!parsed.ok) return { ok: false, fieldErrors: parsed.errors, values };

  const supabase = await createClient();
  const { data: available } = await supabase.rpc("is_username_available", {
    candidate: parsed.data.username,
  });
  if (available === false) return { ok: false, fieldErrors: { username: "That username is taken." }, values };

  const { error } = await supabase.auth.signInWithOtp({
    phone: parsed.data.phone,
    options: { channel: "sms", shouldCreateUser: true },
  });
  if (error) return { ok: false, error: smsError(error), values };

  await setPendingSignup(parsed.data);
  redirect("/register/verify");
}

function smsError(error: { message: string; status?: number; code?: string }): string {
  // Server-side diagnostics only: error code and status, never the phone number or the user's input.
  console.error("[auth] SMS send failed:", { code: error.code, status: error.status });
  if (error.status === 429 || /rate|too many|seconds/i.test(error.message))
    return "Too many attempts. Wait a minute, then try again.";
  return "We couldn't send the code right now. Please try again shortly.";
}

/** Step 2 — verify the SMS code. A verified session now exists. */
export async function verifyOtp(_prev: FormState, formData: FormData): Promise<FormState> {
  const pending = await getPendingSignup();
  if (!pending) redirect("/register");
  const code = otpSchema.safeParse(str(formData, "code"));
  if (!code.success) return { ok: false, fieldErrors: { code: code.error.issues[0].message } };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    phone: pending.phone,
    token: code.data,
    type: "sms",
  });
  if (error || !data.user) return { ok: false, fieldErrors: { code: "That code is wrong or has expired." } };

  // The number already belongs to a finished account → this simply signs them in.
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed_at")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profile?.onboarding_completed_at) {
    await clearPendingSignup();
    redirect("/home");
  }
  redirect("/register/password");
}

export async function resendOtp(): Promise<FormState> {
  const pending = await getPendingSignup();
  if (!pending) redirect("/register");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    phone: pending.phone,
    options: { channel: "sms", shouldCreateUser: true },
  });
  if (error) return { ok: false, error: smsError(error) };
  return { ok: true, error: undefined };
}

/** Step 3 — set the password and attach the identity chosen in step 1. */
export async function setPasswordAndIdentity(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/register");

  const pending = await getPendingSignup();
  const parsed = setPasswordSchema.safeParse({
    password: str(formData, "password"),
    confirm: str(formData, "confirm"),
    username: str(formData, "username") || undefined,
  });
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error.issues) };

  const username = parsed.data.username ?? pending?.username;
  const displayName = pending?.displayName;

  const { data: existing } = await supabase
    .from("profiles")
    .select("username, display_name")
    .eq("id", auth.user.id)
    .maybeSingle();
  const finalUsername = existing?.username ?? username;
  const finalName = existing?.display_name ?? displayName;
  if (!finalName) redirect("/register");
  if (!finalUsername) return { ok: false, fieldErrors: { username: "Choose a username." } };

  const { error: pwError } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (pwError) {
    return {
      ok: false,
      error: /same|different/i.test(pwError.message)
        ? "Choose a different password."
        : "We couldn't set your password. Please try again.",
    };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ username: finalUsername, display_name: finalName })
    .eq("id", auth.user.id);
  if (profileError) {
    if (profileError.code === "23505")
      return {
        ok: false,
        fieldErrors: { username: "That username was just taken. Pick another." },
        values: { needsUsername: "1" },
      };
    return { ok: false, error: "We couldn't save your profile. Please try again." };
  }

  await clearPendingSignup();
  redirect("/onboarding/gym");
}

/** Phone + password sign-in. Error text is deliberately identical for "no such user" and "wrong password". */
export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    country: str(formData, "country"),
    phone: str(formData, "phone"),
    password: str(formData, "password"),
  };
  const parsed = parseLogin(raw);
  if (!parsed.ok)
    return {
      ok: false,
      fieldErrors: parsed.errors,
      values: { phone: raw.phone, country: raw.country },
    };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    phone: parsed.data.phone,
    password: parsed.data.password,
  });
  if (error) {
    const limited = error.status === 429;
    return {
      ok: false,
      error: limited
        ? "Too many attempts. Wait a minute, then try again."
        : "Phone number or password is incorrect.",
      values: { phone: raw.phone, country: raw.country },
    };
  }
  redirect("/home");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  await clearPendingSignup(); // do not leave half-finished sign-up details on a shared device
  redirect("/");
}
