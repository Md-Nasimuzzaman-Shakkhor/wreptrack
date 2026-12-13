import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;

/**
 * Put the signed-in user in exactly one gym. We update-or-insert instead of `upsert` on purpose:
 * `upsert` also rewrites `user_id`, and the database (rightly) lets members change only `gym_id`.
 * The database decides whether the gym may be joined (verified, or created by this user): see `can_join_gym`.
 */
export async function setMyGym(supabase: Db, uid: string, gymId: string): Promise<boolean> {
  const updated = await supabase
    .from("gym_memberships")
    .update({ gym_id: gymId })
    .eq("user_id", uid)
    .select("user_id");
  if (updated.error) {
    console.error("[gyms] update failed:", { code: updated.error.code });
    return false;
  }
  if (updated.data.length > 0) return true;
  const inserted = await supabase.from("gym_memberships").insert({ user_id: uid, gym_id: gymId });
  if (inserted.error) {
    console.error("[gyms] insert failed:", { code: inserted.error.code });
    return false;
  }
  return true;
}
