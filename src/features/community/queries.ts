import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import type { Database } from "@/lib/supabase/database.types";
import { requireSupabaseEnv } from "@/lib/supabase/env";
import { parseCount } from "./count";

/**
 * The verified-member total, shared by everyone, so it is fetched at most once every 5 minutes per server
 * (not once per page view). It uses a cookie-less client (the anon role): the database function returns ONE integer
 * and never any profile data. A failure THROWS so that nothing wrong is ever stored in the cache.
 */
async function fetchVerifiedMemberCount(): Promise<number> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 900 });
  cacheTag("community-count");

  const { url, key } = requireSupabaseEnv();
  const supabase = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await supabase.rpc("verified_member_count");
  const count = error ? null : parseCount(data);
  if (count === null) throw new Error("member count unavailable");
  return count;
}

/** A number, or null when it cannot be read right now (the header then simply hides the badge). */
export async function getCommunityCount(): Promise<number | null> {
  try {
    return await fetchVerifiedMemberCount();
  } catch {
    return null;
  }
}
