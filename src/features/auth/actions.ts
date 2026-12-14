"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/forms/fields";
import { clearPendingReset, getPendingReset, setPendingReset } from "./pending-reset";
import { clearPendingSignup, getPendingSignup, setPendingSignup } from "./pending-signup";
import { hasRecentOtp } from "./recent-otp";
import {
  emailSchema,
  otpSchema,
  parseLogin,
  parseRegister,
  resetPasswordSchema,
  setPasswordSchema,
} from "./schemas";

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? "form");
    out[key] ??= i.message;
  }
  return out;
}

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

/** Step 1 — validate details, email the code. */
export async function startRegistration(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    displayName: str(formData, "displayName"),
    username: str(formData, "username"),
    email: str(formData, "email"),
  };
  const parsed = parseRegister(raw);
  const values = { displayName: raw.displayName, username: raw.username, email: raw.email };
  if (!parsed.ok) return { ok: false, fieldErrors: parsed.errors, values };

  const supabase = await createClient();
  const { data: available } = await supabase.rpc("is_username_available", {
    candidate: parsed.data.username,
  });
  if (available === false) return { ok: false, fieldErrors: { username: "That username is taken." }, values };

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: true },
  });
  if (error) return { ok: false, error: mailError(error), values };

  await setPendingSignup(parsed.data);
  redirect("/register/verify");
}

function mailError(error: { message: string; status?: number; code?: string }): string {
  // Server-side diagnostics only: error code and status, never the email address or the user's input.
  console.error("[auth] email code failed:", { code: error.code, status: error.status });
  if (
    error.code === "over_email_send_rate_limit" ||
    error.status === 429 ||
    /rate|too many|seconds/i.test(error.message)
  )
    return "Too many emails sent. Wait a few minutes, then try again.";
  if (error.code === "email_address_invalid")
    return "That email address can't be used. Check it for typos, or try another address.";
  if (error.code === "email_address_not_authorized")
    return "We can't send emails to this address yet. Email delivery is still being set up.";
  return "We couldn't send the code right now. Please try again shortly.";
}

/** Step 2 — verify the emailed code. A verified session now exists. */
export async function verifyOtp(_prev: FormState, formData: FormData): Promise<FormState> {
  const pending = await getPendingSignup();
  if (!pending) redirect("/register");
  const code = otpSchema.safeParse(str(formData, "code"));
  if (!code.success) return { ok: false, fieldErrors: { code: code.error.issues[0].message } };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: pending.email,
    token: code.data,
    type: "email",
  });
  if (error || !data.user) return { ok: false, fieldErrors: { code: "That code is wrong or has expired." } };

  // The address already belongs to a finished account → this simply signs them in.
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
    email: pending.email,
    options: { shouldCreateUser: true },
  });
  if (error) return { ok: false, error: mailError(error) };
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
    .select("username, display_name, onboarding_completed_at")
    .eq("id", auth.user.id)
    .maybeSingle();
  // Only people who are still signing up may set a password here. Changing a password later needs its own
  // "enter your current password" step (not built yet), otherwise a borrowed session could take the account over.
  if (existing?.onboarding_completed_at) redirect("/home");
  const finalUsername = existing?.username ?? username;
  const finalName = existing?.display_name ?? displayName;
  if (!finalName) redirect("/register");
  if (!finalUsername) return { ok: false, fieldErrors: { username: "Choose a username." } };

  // Save the username first: if someone else just took it, the password stays untouched and the person can simply
  // pick another username and press the button again with the same password.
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

  const { error: pwError } = await supabase.auth.updateUser({ password: parsed.data.password });
  // "same password" only happens when an earlier try already set exactly this password: that is a success.
  if (pwError && !/same/i.test(pwError.message)) {
    return { ok: false, error: "We couldn't set your password. Please try again." };
  }

  await clearPendingSignup();
  redirect("/onboarding/gym");
}

/** Email + password sign-in. Error text is deliberately identical for "no such user" and "wrong password". */
export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = { email: str(formData, "email"), password: str(formData, "password") };
  const parsed = parseLogin(raw);
  if (!parsed.ok) return { ok: false, fieldErrors: parsed.errors, values: { email: raw.email } };

  const supabase = await createClient();
  const { data: signedIn, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    const limited = error.status === 429;
    return {
      ok: false,
      error: limited
        ? "Too many attempts. Wait a minute, then try again."
        : "Email or password is incorrect.",
      values: { email: raw.email },
    };
  }
  // A suspended or closed account cannot start a session.
  const { data: me } = await supabase
    .from("profiles")
    .select("account_status")
    .eq("id", signedIn.user.id)
    .maybeSingle();
  if (me && me.account_status !== "active") {
    await supabase.auth.signOut();
    return { ok: false, error: "This account isn't available.", values: { email: raw.email } };
  }
  redirect("/home");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  await clearPendingSignup(); // do not leave half-finished sign-up details on a shared device
  redirect("/");
}

// ───────────── Forgot password: email → emailed code → new password ─────────────

/** True only for "slow down" answers; every other answer looks the same to the visitor. */
function isRateLimit(error: { message: string; status?: number; code?: string }): boolean {
  return (
    error.code === "over_email_send_rate_limit" ||
    error.status === 429 ||
    /rate|too many|seconds/i.test(error.message)
  );
}

/** Step 1 — ask for a code. The answer never says whether the address has an account (no account guessing). */
export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = str(formData, "email");
  const email = emailSchema.safeParse(raw);
  if (!email.success)
    return {
      ok: false,
      fieldErrors: { email: raw.trim() ? email.error.issues[0].message : "Enter your email address." },
      values: { email: raw },
    };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { shouldCreateUser: false },
  });
  if (error && isRateLimit(error))
    return {
      ok: false,
      error: "Too many emails sent. Wait a few minutes, then try again.",
      values: { email: raw },
    };
  if (error) console.error("[auth] reset code not sent:", { code: error.code, status: error.status });
  await setPendingReset(email.data);
  redirect("/forgot-password/code");
}

export async function resendResetCode(): Promise<FormState> {
  const pending = await getPendingReset();
  if (!pending) redirect("/forgot-password");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: pending.email,
    options: { shouldCreateUser: false },
  });
  if (error && isRateLimit(error))
    return { ok: false, error: "Too many emails sent. Wait a few minutes, then try again." };
  return { ok: true, error: undefined };
}

/** Step 2 — check the code. Success signs the person in with a fresh code-based session. */
export async function verifyResetCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const pending = await getPendingReset();
  if (!pending) redirect("/forgot-password");
  const code = otpSchema.safeParse(str(formData, "code"));
  if (!code.success) return { ok: false, fieldErrors: { code: code.error.issues[0].message } };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: pending.email,
    token: code.data,
    type: "email",
  });
  if (error || !data.user) return { ok: false, fieldErrors: { code: "That code is wrong or has expired." } };
  redirect("/reset-password");
}

/** Step 3 — choose the new password. Only allowed right after an emailed code, and it signs out every other device. */
export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/forgot-password");
  const { data: claims } = await supabase.auth.getClaims();
  if (!hasRecentOtp((claims?.claims as { amr?: unknown } | undefined)?.amr, Date.now()))
    return {
      ok: false,
      error: "For your safety this step needs a fresh email code. Start again from Forgot password.",
    };

  const parsed = resetPasswordSchema.safeParse({
    password: str(formData, "password"),
    confirm: str(formData, "confirm"),
  });
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error.issues) };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error)
    return {
      ok: false,
      error: /same|different/i.test(error.message)
        ? "Choose a different password."
        : "We couldn't set your password. Please try again.",
    };
  await supabase.auth.signOut({ scope: "others" }); // a stolen session on another device stops working
  await clearPendingReset();
  redirect("/home");
}
