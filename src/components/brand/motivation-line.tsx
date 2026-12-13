import { getPageMotivation, type MotivationPage } from "@/content/motivation";
import { cn } from "@/lib/utils";

/** One restrained, page-specific motivational line with a leading steel bar. */
export function MotivationLine({ page, className }: { page: MotivationPage; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2.5 text-titanium", className)}>
      <span aria-hidden className="h-px w-6 shrink-0 bg-steel" />
      <span className="font-heading text-[0.95rem] tracking-[0.14em]">{getPageMotivation(page)}</span>
    </p>
  );
}
