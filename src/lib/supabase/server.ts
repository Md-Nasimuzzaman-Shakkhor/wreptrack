import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { requireSupabaseEnv } from "./env";

/** Supabase client for Server Components, Server Actions and Route Handlers. Runs AS the signed-in user. */
export async function createClient() {
  // Reading cookies first marks this work as request-time, so builds never try to run it without a browser.
  const cookieStore = await cookies();
  // Supabase reads the current time (session expiry) inside its auth calls. Next requires `await io()` first so that
  // time is never baked into a prefetched/prerendered shell. During a real request this resolves immediately.
  await io();
  const { url, key } = requireSupabaseEnv();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, { ...options, httpOnly: true }),
          );
        } catch {
          // Called from a Server Component (read-only cookies). The proxy refreshes the session instead.
        }
      },
    },
  });
}
