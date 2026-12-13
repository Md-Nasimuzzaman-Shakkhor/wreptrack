import Image from "next/image";
import { Dumbbell } from "lucide-react";
import { cn } from "@/lib/utils";
import { MUSCLE_LABEL, type MuscleGroup } from "@/content/exercise-catalog";

/**
 * Square exercise tile. Shared exercises carry an illustration (`illustration_path`, an SVG in /public/exercises).
 * Custom exercises have none, so they show a steel tile with the muscle group instead of pretend artwork.
 * SVGs are already tiny and sharp at any size, so Next's image optimiser is skipped (`unoptimized`).
 */
export function ExerciseThumb({
  muscle,
  src,
  name,
  className,
  size = 160,
  priority = false,
}: {
  muscle: MuscleGroup;
  src?: string | null;
  name?: string;
  className?: string;
  size?: number;
  priority?: boolean;
}) {
  const box = cn(
    "relative aspect-square shrink-0 overflow-hidden rounded-sm border border-gunmetal bg-obsidian",
    className,
  );
  if (src) {
    return (
      <div className={box}>
        <Image
          src={src}
          alt={name ? `${name} illustration` : ""}
          width={size}
          height={size}
          unoptimized
          priority={priority}
          className="size-full object-cover"
        />
      </div>
    );
  }
  return (
    <div className={cn(box, "flex flex-col items-center justify-center gap-0.5 text-steel")} aria-hidden>
      <Dumbbell className="size-1/3" />
      <span className="font-heading text-[0.7rem] tracking-[0.12em] uppercase">{MUSCLE_LABEL[muscle]}</span>
    </div>
  );
}
