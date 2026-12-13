import { cn } from "@/lib/utils";

/** Signature7 Tech's mark: a single pen stroke forming an "S", underlined like a signature. */
export function SignatureMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" className={cn("h-4 w-auto", className)} aria-hidden fill="none">
      <path
        d="M17.5 3.2C15.6 1.6 10.2 1.6 9.6 4.6C9 7.6 17.4 7.9 16.6 11.6C15.8 15.3 8.4 15.1 6.2 12.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M2 17.6C9 16.4 18 16.2 26 17"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity=".6"
      />
    </svg>
  );
}

type LockupProps = {
  className?: string;
  /** full: "A SIGNATURE7 TECH PRODUCT" · compact: "SIGNATURE7 TECH" · stacked: two lines for footers/reports */
  variant?: "full" | "compact" | "stacked";
};

/** Parent-company attribution lockup. Shown on every main surface (see docs/DESIGN_SYSTEM.md). */
export function SignatureTechLockup({ className, variant = "full" }: LockupProps) {
  if (variant === "stacked") {
    return (
      <span className={cn("inline-flex items-center gap-3 text-steel", className)}>
        <SignatureMark className="h-7 text-titanium" />
        <span className="flex flex-col gap-1">
          <span className="label-caps text-[0.625rem]">A product of</span>
          <span className="font-heading text-lg tracking-[0.16em] text-platinum">Signature7 Tech</span>
        </span>
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-steel", className)}>
      <SignatureMark className="h-3.5 text-titanium" />
      <span className="label-caps text-[0.625rem] leading-none tracking-[0.18em] whitespace-nowrap">
        {variant === "full" ? "A Signature7 Tech Product" : "Signature7 Tech"}
      </span>
    </span>
  );
}
