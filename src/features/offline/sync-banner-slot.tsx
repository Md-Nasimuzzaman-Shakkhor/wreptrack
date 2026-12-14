import { getUser } from "@/lib/auth/session";
import { SyncBanner } from "./sync-banner";

/** Finds out who is signed in (on the server) and hands the id to the bar. Inside its own Suspense, so it never delays a page. */
export async function SyncBannerSlot() {
  const user = await getUser();
  return user ? <SyncBanner userId={user.id} /> : null;
}
