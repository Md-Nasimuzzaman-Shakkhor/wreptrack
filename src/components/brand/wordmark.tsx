import { cn } from "@/lib/utils";
import { Monogram } from "./monogram";

type WordmarkProps = {
  className?: string;
  /** Show the WR monogram before the word. */
  withMark?: boolean;
  size?: "sm" | "md" | "lg";
};

const sizes = {
  sm: { mark: "size-7", text: "text-[1.25rem]" },
  md: { mark: "size-9", text: "text-[1.625rem]" },
  lg: { mark: "size-14", text: "text-[2.75rem]" },
} as const;

/** Full WRepTrack wordmark: WREP in polished metal, TRACK in brushed steel. */
export function Wordmark({ className, withMark = true, size = "md" }: WordmarkProps) {
  const s = sizes[size];
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      {withMark && (
        <Monogram title={null} compact={size === "sm"} className={size === "sm" ? undefined : s.mark} />
      )}
      <span className={cn("font-display leading-none tracking-[0.02em]", s.text)}>
        <span className="sr-only">WRepTrack</span>
        <span className="text-metal" aria-hidden>
          WREP
        </span>
        <span className="text-steel" aria-hidden>
          TRACK
        </span>
      </span>
    </span>
  );
}
