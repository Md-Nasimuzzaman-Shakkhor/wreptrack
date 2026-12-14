import { connection } from "next/server";
import { getCommunityCount } from "@/features/community/queries";
import { CommunityCountBadge } from "./community-count-badge";

/**
 * Streams the real member count into the shared header. It sits inside its own <Suspense>, so the header and the page
 * never wait for it, and a failure only hides the badge. `connection()` keeps it out of the build-time snapshot, so a
 * number (or a temporary failure) is never baked into the page: the 5-minute server cache does the caching.
 */
export async function CommunityCountSlot() {
  await connection();
  const count = await getCommunityCount();
  return <CommunityCountBadge count={count} />;
}
