/**
 * Has this session been created by an emailed code in the last few minutes?
 * The password-reset step may only run right after the owner of the mailbox typed the code, so a session that
 * was borrowed, left logged in on a shared phone, or simply old cannot be used to set a new password.
 * `amr` is the list of "authentication methods" Supabase writes into the session token: [{ method, timestamp }].
 */
const CODE_METHODS = new Set(["otp", "magiclink", "email"]);

export function hasRecentOtp(amr: unknown, nowMs: number, maxAgeMs = 15 * 60 * 1000): boolean {
  if (!Array.isArray(amr)) return false;
  return amr.some((entry) => {
    if (typeof entry !== "object" || entry === null) return false;
    const { method, timestamp } = entry as { method?: unknown; timestamp?: unknown };
    if (typeof method !== "string" || !CODE_METHODS.has(method)) return false;
    if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) return false;
    const ageMs = nowMs - timestamp * 1000; // timestamps are in seconds
    return ageMs >= -60_000 && ageMs <= maxAgeMs; // a minute of clock difference is fine; the future is not
  });
}
