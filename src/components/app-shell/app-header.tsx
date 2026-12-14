import { Suspense } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { Monogram } from "@/components/brand/monogram";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { Wordmark } from "@/components/brand/wordmark";
import { HeaderProfileButton } from "./header-profile-button";
import { UserAvatar } from "./user-avatar";
import { CommunityCountBadge } from "./community-count-badge";
import { CommunityCountSlot } from "./community-count-slot";

/**
 * The ONE authenticated header, shared by every main page via the (app) layout.
 * Right side: community count (real, cached 5 minutes, hidden if unavailable) · notifications · profile.
 */
export function AppHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-gunmetal bg-obsidian/90 backdrop-blur-md">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-6">
        {/* mobile: monogram + compact lockup · desktop: sidebar carries the wordmark */}
        <Link
          href="/home"
          className="flex h-full min-w-0 items-center gap-2 lg:hidden"
          aria-label="WRepTrack home"
        >
          <Monogram title={null} compact className="shrink-0" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-display text-[1.05rem] leading-none tracking-[0.03em] text-platinum">
              WRepTrack
            </span>
            <SignatureTechLockup
              variant="compact"
              className="[&>span]:text-[0.5rem] [&>span]:tracking-[0.14em] [&>svg]:h-2.5"
            />
          </span>
        </Link>
        <div className="hidden lg:block">
          <SignatureTechLockup />
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Suspense fallback={<CommunityCountBadge count="loading" />}>
            <CommunityCountSlot />
          </Suspense>
          <button
            type="button"
            aria-label="Notifications"
            className="inline-flex size-11 items-center justify-center rounded-sm text-titanium transition-colors hover:bg-carbon-raised hover:text-platinum"
          >
            <Bell className="size-5" strokeWidth={1.7} aria-hidden />
          </button>
          <Suspense fallback={<UserAvatar path={null} name={null} className="mx-1.5" />}>
            <HeaderProfileButton />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

export { Wordmark };
