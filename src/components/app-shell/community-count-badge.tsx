import { UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * WRepTrack Community Count badge.
 *
 *  count: number    → real verified member total (from the database, Phase 7)
 *  count: "loading" → subtle skeleton while the value is on its way
 *  count: null      → unavailable: render NOTHING (never a fake number, never a fake zero)
 *
 * The real number comes from the database (verified_member_count), cached for 5 minutes. Nothing here invents a number.
 */
export type CommunityCount = number | "loading" | null;

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en");

export function CommunityCountBadge({ count, className }: { count: CommunityCount; className?: string }) {
  if (count === null) return null;

  const base =
    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border border-gunmetal bg-carbon px-2 sm:gap-2 sm:px-2.5";

  if (count === "loading") {
    return (
      <span className={cn(base, className)} role="status" aria-label="Loading member count">
        <UsersRound className="size-3.5 text-steel" aria-hidden />
        <span className="h-3.5 w-8 animate-pulse rounded-[1px] bg-gunmetal" />
      </span>
    );
  }

  return (
    <span className={cn(base, className)} title={`${full.format(count)} verified WRepTrack members`}>
      <UsersRound className="size-3.5 text-titanium" aria-hidden />
      <span className="font-numeric text-[1.15rem] leading-none text-platinum">
        <span className="sm:hidden">{count >= 10_000 ? compact.format(count) : full.format(count)}</span>
        <span className="hidden sm:inline">{full.format(count)}</span>
      </span>
      {/* label is visually hidden on phones to protect header width, but always read by screen readers */}
      <span className="sr-only sm:not-sr-only sm:font-heading sm:text-sm sm:tracking-[0.14em] sm:text-steel">
        Members
      </span>
    </span>
  );
}
