import "server-only";
import { cookies } from "next/headers";
import { pendingSignupSchema, type PendingSignup } from "./schemas";

const COOKIE = "wrt_signup";
const MAX_AGE = 60 * 15;

export async function setPendingSignup(data: PendingSignup) {
  (await cookies()).set(COOKIE, JSON.stringify(data), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function getPendingSignup(): Promise<PendingSignup | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = pendingSignupSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function clearPendingSignup() {
  (await cookies()).delete(COOKIE);
}
