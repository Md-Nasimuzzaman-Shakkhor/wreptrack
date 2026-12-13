import { cn } from "@/lib/utils";

/** Signature7 Tech's mark: a pen-stroke "S" and an angular "7", underlined like a signature. */
export function SignatureMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 20" className={cn("h-4 w-auto", className)} aria-hidden fill="none">
      <path
        d="M15.5 3.2C13.6 1.6 8.2 1.6 7.6 4.6C7 7.6 15.4 7.9 14.6 11.6C13.8 15.3 6.4 15.1 4.2 12.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M19.5 2.8H28.2L23.4 15"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M1.5 17.8C10 16.6 22 16.4 32.5 17.2"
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
