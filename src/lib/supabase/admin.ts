import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { requireSupabaseEnv } from "./env";

/**
 * Supabase client with FULL admin power (bypasses Row Level Security).
 * SERVER ONLY: `server-only` makes the build fail if this is ever imported into browser code.
 * Never expose, log or return the key. Used for account deletion (later) and the dev-only login bypass.
 */
export function createAdminClient() {
  const { url } = requireSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set (server-only secret).");
  return createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
