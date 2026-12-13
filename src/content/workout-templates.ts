import type { MuscleGroup } from "./exercise-catalog";

/** A ready-made workout day. `exercises` are catalogue slugs (checked against the catalogue by a test). */
export type DayPreset = {
  key: string;
  name: string;
  muscles: readonly MuscleGroup[];
  exercises: readonly string[];
};

export const DAY_PRESETS: Record<string, DayPreset> = {
  "back-biceps": {
    key: "back-biceps",
    name: "Back + Biceps",
    muscles: ["back", "biceps"],
    exercises: [
      "lat-pulldown",
      "seated-cable-row",
      "barbell-bent-over-row",
      "single-arm-dumbbell-row",
      "standing-barbell-curl",
      "hammer-curl",
      "dumbbell-biceps-curl",
    ],
  },
  "chest-triceps": {
    key: "chest-triceps",
    name: "Chest + Triceps",
    muscles: ["chest", "triceps"],
    exercises: [
      "barbell-bench-press",
      "incline-dumbbell-press",
      "cable-chest-fly",
      "cable-triceps-pushdown",
      "skull-crushers",
    ],
  },
  shoulders: {
    key: "shoulders",
    name: "Shoulders",
    muscles: ["shoulders"],
    exercises: [
      "seated-shoulder-press",
      "dumbbell-lateral-raise",
      "rear-delt-fly",
      "face-pull",
      "upright-row",
    ],
  },
  legs: {
    key: "legs",
    name: "Legs",
    muscles: ["legs"],
    exercises: [
      "barbell-squat",
      "leg-press",
      "romanian-deadlift",
      "leg-extension",
      "lying-leg-curl",
      "standing-calf-raise",
    ],
  },
  push: {
    key: "push",
    name: "Push",
    muscles: ["chest", "shoulders", "triceps"],
    exercises: [
      "barbell-bench-press",
      "seated-shoulder-press",
      "incline-dumbbell-press",
      "dumbbell-lateral-raise",
      "cable-triceps-pushdown",
    ],
  },
  pull: {
    key: "pull",
    name: "Pull",
    muscles: ["back", "shoulders", "biceps"],
    exercises: [
      "lat-pulldown",
      "seated-cable-row",
      "barbell-bent-over-row",
      "face-pull",
      "standing-barbell-curl",
      "hammer-curl",
    ],
  },
  upper: {
    key: "upper",
    name: "Upper",
    muscles: ["back", "chest", "shoulders", "biceps", "triceps"],
    exercises: [
      "barbell-bench-press",
      "lat-pulldown",
      "seated-shoulder-press",
      "seated-cable-row",
      "dumbbell-biceps-curl",
      "cable-triceps-pushdown",
    ],
  },
  lower: {
    key: "lower",
    name: "Lower",
    muscles: ["legs"],
    exercises: [
      "barbell-squat",
      "romanian-deadlift",
      "leg-press",
      "lying-leg-curl",
      "standing-calf-raise",
      "hip-thrust",
    ],
  },
  chest: {
    key: "chest",
    name: "Chest",
    muscles: ["chest"],
    exercises: [
      "barbell-bench-press",
      "incline-dumbbell-press",
      "flat-dumbbell-press",
      "pec-deck-fly",
      "cable-crossover",
    ],
  },
  back: {
    key: "back",
    name: "Back",
    muscles: ["back"],
    exercises: ["lat-pulldown", "seated-cable-row", "barbell-bent-over-row", "pull-up", "deadlift"],
  },
  arms: {
    key: "arms",
    name: "Arms",
    muscles: ["biceps", "triceps"],
    exercises: [
      "standing-barbell-curl",
      "hammer-curl",
      "dumbbell-biceps-curl",
      "cable-triceps-pushdown",
      "skull-crushers",
    ],
  },
  "full-body": {
    key: "full-body",
    name: "Full Body",
    muscles: ["back", "chest", "shoulders", "biceps", "triceps", "legs"],
    exercises: [
      "barbell-squat",
      "barbell-bench-press",
      "lat-pulldown",
      "seated-shoulder-press",
      "dumbbell-biceps-curl",
      "cable-triceps-pushdown",
    ],
  },
};

export type RoutineTemplate = {
  key: string;
  name: string;
  blurb: string;
  days: readonly string[]; // keys of DAY_PRESETS
};

/** The routines offered in "New routine". Single-day ones are handy for people who train one split at a time. */
export const ROUTINE_TEMPLATES: readonly RoutineTemplate[] = [
  { key: "back-biceps", name: "Back + Biceps", blurb: "One day", days: ["back-biceps"] },
  { key: "chest-triceps", name: "Chest + Triceps", blurb: "One day", days: ["chest-triceps"] },
  { key: "shoulders", name: "Shoulders", blurb: "One day", days: ["shoulders"] },
  { key: "legs", name: "Legs", blurb: "One day", days: ["legs"] },
  { key: "ppl", name: "Push / Pull / Legs", blurb: "3 days", days: ["push", "pull", "legs"] },
  { key: "upper-lower", name: "Upper / Lower", blurb: "2 days", days: ["upper", "lower"] },
  {
    key: "bro-split",
    name: "Bro Split",
    blurb: "5 days",
    days: ["chest", "back", "shoulders", "arms", "legs"],
  },
  { key: "full-body", name: "Full Body", blurb: "One day", days: ["full-body"] },
];

export const TEMPLATE_KEYS = ROUTINE_TEMPLATES.map((t) => t.key);

/** The shape `public.create_split` expects. */
export type SplitDaysPayload = { name: string; muscle_groups: string[]; exercises: string[] }[];

export function presetToPayload(p: DayPreset): SplitDaysPayload[number] {
  return { name: p.name, muscle_groups: [...p.muscles], exercises: [...p.exercises] };
}

export function templatePayload(key: string): { name: string; days: SplitDaysPayload } | null {
  const t = ROUTINE_TEMPLATES.find((x) => x.key === key);
  if (!t) return null;
  return {
    name: t.name,
    days: t.days.map((d) => presetToPayload(DAY_PRESETS[d]!)),
  };
}
