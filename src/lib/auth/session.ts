import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type MyProfile = {
  id: string;
  username: string | null;
  display_name: string | null;
  wrepcheck_id: string;
  avatar_path: string | null;
  weight_unit: "kg" | "lb";
  weekly_target: number;
  onboarding_completed_at: string | null;
  account_status: string;
  created_at: string;
};

/** The verified signed-in user (asks the Auth server, so it cannot be spoofed by a forged cookie). */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
});

export const getMyProfile = cache(async (): Promise<MyProfile | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, wrepcheck_id, avatar_path, weight_unit, weekly_target, onboarding_completed_at, account_status, created_at",
    )
    .eq("id", user.id)
    .maybeSingle();
  return data ?? null;
});

/** For pages that require a finished account. Sends everyone else to the right place. */
export async function requireOnboardedProfile(): Promise<MyProfile> {
  const profile = await getMyProfile();
  if (!profile) redirect("/login");
  // an account an admin has suspended or closed is signed out (a route handler can clear the cookies; a page cannot)
  if (profile.account_status !== "active") redirect("/auth/unavailable");
  if (!profile.onboarding_completed_at) redirect("/onboarding/gym");
  return profile;
}

export function avatarUrl(path: string | null): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base ? `${base}/storage/v1/object/public/avatars/${path}` : null;
}

/** For onboarding pages: signed in, identity set, not finished yet. */
export async function requireOnboardingProfile(): Promise<MyProfile> {
  const profile = await getMyProfile();
  if (!profile) redirect("/login");
  if (profile.onboarding_completed_at) redirect("/home");
  if (!profile.username || !profile.display_name) redirect("/register/password");
  return profile;
}
