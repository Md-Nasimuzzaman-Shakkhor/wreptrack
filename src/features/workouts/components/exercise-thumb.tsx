import { Dumbbell } from "lucide-react";
import { cn } from "@/lib/utils";
import { MUSCLE_LABEL, type MuscleGroup } from "@/content/exercise-catalog";

/**
 * Square exercise tile. Phase 4 supplies real illustrations (`illustration_path`); until then this steel
 * placeholder shows the muscle group, so nothing pretends to be artwork that does not exist yet.
 */
export function ExerciseThumb({ muscle, className }: { muscle: MuscleGroup; className?: string }) {
  return (
    <div
      className={cn(
        "relative flex aspect-square shrink-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-sm border border-gunmetal bg-obsidian text-steel",
        className,
      )}
      aria-hidden
    >
      <Dumbbell className="size-1/3" />
      <span className="font-heading text-[0.7rem] tracking-[0.12em] uppercase">{MUSCLE_LABEL[muscle]}</span>
    </div>
  );
}
