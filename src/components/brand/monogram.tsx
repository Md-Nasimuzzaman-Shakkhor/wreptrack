import { useId } from "react";
import { cn } from "@/lib/utils";

type MonogramProps = {
  className?: string;
  /** Accessible name. Pass `null` when the monogram sits next to visible "WRepTrack" text. */
  title?: string | null;
  /** Drop the barbell plates and zoom on the letters — clearer at ≤ 36px (headers, favicons in tabs). */
  compact?: boolean;
};

/**
 * WR monogram. The R's bowl closes on a loaded barbell that runs through both letters:
 * the bar is literally what holds the mark together. Built from straight, mitred strokes so it stays
 * legible down to a 16px favicon.
 */
export function Monogram({ className, title = "WRepTrack", compact = false }: MonogramProps) {
  const id = useId();
  const gradient = `wr-metal-${id}`;
  return (
    <svg
      viewBox={compact ? "5 10 54 44" : "0 0 64 64"}
      className={cn(compact ? "h-7 w-[2.1rem]" : "size-8", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title ?? undefined}
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4F4F4" />
          <stop offset="0.5" stopColor="#C8CDD3" />
          <stop offset="1" stopColor="#929BA5" />
        </linearGradient>
      </defs>
      <MonogramPaths gradientId={gradient} />
    </svg>
  );
}

/** Raw paths, shared with the icon generator so every icon matches the in-app mark exactly. */
export function MonogramPaths({ gradientId }: { gradientId: string }) {
  return (
    <>
      {/* barbell: plates, collars, bar */}
      <rect x="2" y="21" width="5" height="22" rx="0.75" fill="#929BA5" />
      <rect x="7.5" y="26" width="2.5" height="12" fill="#5C636B" />
      <rect x="57" y="21" width="5" height="22" rx="0.75" fill="#929BA5" />
      <rect x="54" y="26" width="2.5" height="12" fill="#5C636B" />
      <rect x="10" y="30.75" width="44" height="2.5" fill="#C8CDD3" />
      {/* W + R as solid machined letterforms; the bar runs behind them */}
      <g
        fill={`url(#${gradientId})`}
        fillRule="evenodd"
        transform="translate(32 32) scale(.92) translate(-32.25 -32)"
      >
        <path d="M8 15H14L17.2 35L20.5 25H25.5L28.8 35L32 15H38L32.5 49H26.8L23 37L19.2 49H13.5Z" />
        <path d="M38 15H50L55 20V27.5L51 31.5L56.5 49H50L45.2 33H44V49H38ZM44 20.5V27.5H48L49.5 26V22L48 20.5Z" />
      </g>
    </>
  );
}
