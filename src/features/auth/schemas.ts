import { z } from "zod";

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

/** Email address: trimmed, lower-cased, max 254 characters (the standard limit). */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "That email address is too long.")
  .pipe(z.email("Enter a valid email address."));

/** Supabase email codes are 6–8 digits depending on project settings; we accept that whole range. */
export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6,8}$/, "Enter the code from your email.");

type Errors = Record<string, string>;
export type Parsed<T> = { ok: true; data: T } | { ok: false; errors: Errors };

/** Validates every field independently so the user sees ALL problems at once. */
export function parseRegister(raw: {
  displayName: string;
  username: string;
  email: string;
}): Parsed<PendingSignup> {
  const errors: Errors = {};
  const name = displayNameSchema.safeParse(raw.displayName);
  if (!name.success) errors.displayName = name.error.issues[0].message;
  const user = usernameSchema.safeParse(raw.username);
  if (!user.success) errors.username = user.error.issues[0].message;
  const email = emailSchema.safeParse(raw.email);
  if (!email.success)
    errors.email = raw.email.trim() ? email.error.issues[0].message : "Enter your email address.";
  if (Object.keys(errors).length || !name.success || !user.success || !email.success)
    return { ok: false, errors };
  return { ok: true, data: { displayName: name.data, username: user.data, email: email.data } };
}

export function parseLogin(raw: {
  email: string;
  password: string;
}): Parsed<{ email: string; password: string }> {
  const errors: Errors = {};
  const email = emailSchema.safeParse(raw.email);
  if (!email.success)
    errors.email = raw.email.trim() ? email.error.issues[0].message : "Enter your email address.";
  if (!raw.password) errors.password = "Enter your password.";
  if (Object.keys(errors).length || !email.success) return { ok: false, errors };
  return { ok: true, data: { email: email.data, password: raw.password } };
}

export const setPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string(), username: usernameSchema.optional() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match." });

export const resetPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match." });

/** Cookie that carries sign-up details between steps (httpOnly; never put in the URL). */
export const pendingSignupSchema = z.object({
  email: emailSchema,
  displayName: displayNameSchema,
  username: usernameSchema,
});
export type PendingSignup = z.infer<typeof pendingSignupSchema>;
