import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Where an account that an admin has suspended or closed is sent. A Server Component cannot clear cookies, a
 * route handler can: sign the session out, then show the login page with a plain explanation.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login?unavailable=1", request.url));
}
