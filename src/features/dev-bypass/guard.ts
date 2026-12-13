// DEV-BYPASS — temporary testing aid. To remove it before launch: delete the folder src/features/dev-bypass,
// delete the lines marked "DEV-BYPASS" in src/app/(auth)/login/page.tsx, remove DEV_BYPASS_LOGIN from .env.local,
// and delete the test users (see docs/DECISIONS.md → "Dev login bypass").

/** Pure check so it can be unit-tested. EVERY condition must hold or the bypass is off. */
export function isDevBypassAllowed(env: Record<string, string | undefined>): boolean {
  return (
    env.NODE_ENV === "development" && // `next dev` only. `next build` / `next start` / Vercel are "production".
    env.DEV_BYPASS_LOGIN === "true" && // explicit opt-in in .env.local
    !env.VERCEL && // never on Vercel, even if someone sets the flag there by mistake
    !env.VERCEL_ENV &&
    Boolean(env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

/** "off": hide everything · "needs-key": flag is on but the secret key is missing · "on": ready. */
export type DevBypassStatus = "off" | "needs-key" | "on";

export function devBypassStatus(env: Record<string, string | undefined>): DevBypassStatus {
  if (env.NODE_ENV !== "development" || env.DEV_BYPASS_LOGIN !== "true" || env.VERCEL || env.VERCEL_ENV)
    return "off";
  return env.SUPABASE_SERVICE_ROLE_KEY ? "on" : "needs-key";
}

export function getDevBypassStatus(): DevBypassStatus {
  return devBypassStatus(process.env as Record<string, string | undefined>);
}

export function isDevBypassEnabled(): boolean {
  return isDevBypassAllowed(process.env as Record<string, string | undefined>);
}

/** Only requests that really come from this computer may use the bypass. */
export function isLocalHost(host: string | null): boolean {
  if (!host) return false;
  const name = host.split(":")[0].toLowerCase();
  return name === "localhost" || name === "127.0.0.1" || name === "[::1]";
}
