import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { emailSchema } from "./schemas";

/** Carries the email address between the "forgot password" steps (httpOnly; never put in the URL). */
const COOKIE = "wrt_reset";
const MAX_AGE = 60 * 15;
const schema = z.object({ email: emailSchema });

export async function setPendingReset(email: string) {
  (await cookies()).set(COOKIE, JSON.stringify({ email }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function getPendingReset(): Promise<{ email: string } | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function clearPendingReset() {
  (await cookies()).delete(COOKIE);
}
