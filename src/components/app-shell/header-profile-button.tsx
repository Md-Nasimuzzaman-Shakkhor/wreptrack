import Link from "next/link";
import { getMyProfile } from "@/lib/auth/session";
import { UserAvatar } from "./user-avatar";

export async function HeaderProfileButton() {
  const profile = await getMyProfile();
  return (
    <Link
      href="/profile"
      aria-label="Your profile"
      className="inline-flex size-11 items-center justify-center rounded-sm"
    >
      <UserAvatar path={profile?.avatar_path ?? null} name={profile?.display_name ?? null} />
    </Link>
  );
}
