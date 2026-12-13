import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MUSCLE_LABEL, type MuscleGroup } from "@/content/exercise-catalog";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm text-titanium hover:text-platinum"
    >
      <ArrowLeft className="size-4" aria-hidden /> {children}
    </Link>
  );
}

const MESSAGES: Record<string, string> = {
  limit:
    "You've reached the limit here (10 routines, 14 days per routine, 30 exercises per day). Remove one first.",
  failed: "Something went wrong and nothing was changed. Please try again.",
};

/** Shows the result of a failed button action (the actions redirect back with ?error=…). */
export function ErrorBanner({ code }: { code?: string }) {
  if (!code) return null;
  return (
    <p
      role="alert"
      className="mb-4 rounded-sm border border-titanium bg-carbon-raised px-3 py-2.5 text-sm text-platinum"
    >
      <span aria-hidden className="mr-2 font-heading">
        ▲
      </span>
      {Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : MESSAGES.failed}
    </p>
  );
}

export function MuscleChips({ muscles }: { muscles: readonly string[] }) {
  if (muscles.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Muscle groups">
      {muscles.map((m) => (
        <li
          key={m}
          className="rounded-sm border border-gunmetal px-2 py-0.5 font-heading text-xs tracking-[0.1em] text-steel uppercase"
        >
          {MUSCLE_LABEL[m as MuscleGroup] ?? m}
        </li>
      ))}
    </ul>
  );
}

export function Skeleton({ className = "h-48" }: { className?: string }) {
  return <div className={`animate-pulse rounded-sm bg-carbon-raised ${className}`} aria-label="Loading" />;
}
