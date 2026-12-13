import { z } from "zod";
import { normalizePhone } from "@/lib/phone";

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "root",
  "support",
  "help",
  "system",
  "moderator",
  "mod",
  "staff",
  "wreptrack",
  "signature7",
  "signature7tech",
  "official",
  "null",
  "undefined",
  "me",
  "api",
]);

export const usernameSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_]{3,20}$/, "3–20 characters: letters, numbers and underscore only.")
  .refine((v) => !RESERVED_USERNAMES.has(v.toLowerCase()), "That username is reserved.");

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Enter your name.")
  .max(40, "Keep it under 40 characters.");

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code.");

type Errors = Record<string, string>;
export type Parsed<T> = { ok: true; data: T } | { ok: false; errors: Errors };

function phoneToE164(country: string, phone: string): { e164?: string; error?: string } {
  if (!phone.trim()) return { error: "Enter your phone number." };
  const e164 = normalizePhone(country, phone);
  return e164 ? { e164 } : { error: "That doesn't look like a valid phone number." };
}

/** Validates every field independently so the user sees ALL problems at once. */
export function parseRegister(raw: {
  displayName: string;
  username: string;
  country: string;
  phone: string;
}): Parsed<PendingSignup> {
  const errors: Errors = {};
  const name = displayNameSchema.safeParse(raw.displayName);
  if (!name.success) errors.displayName = name.error.issues[0].message;
  const user = usernameSchema.safeParse(raw.username);
  if (!user.success) errors.username = user.error.issues[0].message;
  const phone = phoneToE164(raw.country, raw.phone);
  if (phone.error) errors.phone = phone.error;
  if (Object.keys(errors).length || !name.success || !user.success || !phone.e164)
    return { ok: false, errors };
  return { ok: true, data: { displayName: name.data, username: user.data, phone: phone.e164 } };
}

export function parseLogin(raw: {
  country: string;
  phone: string;
  password: string;
}): Parsed<{ phone: string; password: string }> {
  const errors: Errors = {};
  const phone = phoneToE164(raw.country, raw.phone);
  if (phone.error) errors.phone = phone.error;
  if (!raw.password) errors.password = "Enter your password.";
  if (Object.keys(errors).length || !phone.e164) return { ok: false, errors };
  return { ok: true, data: { phone: phone.e164, password: raw.password } };
}

export const setPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string(), username: usernameSchema.optional() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match." });

/** Cookie that carries sign-up details between steps (httpOnly; never put in the URL). */
export const pendingSignupSchema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  displayName: displayNameSchema,
  username: usernameSchema,
});
export type PendingSignup = z.infer<typeof pendingSignupSchema>;
