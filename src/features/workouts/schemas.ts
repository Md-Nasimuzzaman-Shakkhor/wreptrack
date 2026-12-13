import { z } from "zod";
import { EQUIPMENT_LIST, MUSCLE_GROUPS } from "@/content/exercise-catalog";
import { TEMPLATE_KEYS } from "@/content/workout-templates";

export const uuidSchema = z.uuid();

/** Names of routines and days: letters (any language), numbers, spaces and a few separators. */
export const workoutNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a name.")
  .max(40, "Keep it under 40 characters.")
  .regex(/^[\p{L}\p{M}\p{N} +/&'.,()-]+$/u, "Use letters, numbers and spaces only.");

export const muscleGroupsSchema = z
  .array(z.enum(MUSCLE_GROUPS as unknown as [string, ...string[]]))
  .max(6)
  .transform((a) => [...new Set(a)]);

export const templateKeySchema = z.enum(TEMPLATE_KEYS as [string, ...string[]]);

export const directionSchema = z.coerce
  .number()
  .int()
  .refine((n) => n === -1 || n === 1, "Bad direction.");

/** Search text for the exercise picker. Strips characters that have meaning inside PostgREST filters. */
export function sanitizeExerciseSearch(q: string): string {
  return q
    .replace(/[^\p{L}\p{M}\p{N} .'-]/gu, "")
    .trim()
    .slice(0, 60);
}

// ───────────────────────────── custom exercises ─────────────────────────────
const exerciseNameSchema = z
  .string()
  .trim()
  .min(2, "Enter a name (at least 2 characters).")
  .max(60, "Keep it under 60 characters.")
  .regex(/^[\p{L}\p{M}\p{N} +/&'.,()-]+$/u, "Use letters, numbers and spaces only.");

const exerciseDescriptionSchema = z
  .string()
  .trim()
  .max(300, "Keep it under 300 characters.")
  // plain text only: letters, numbers, spaces and common punctuation (no markup)
  .regex(/^[\p{L}\p{M}\p{N}\p{Zs}\n.,;:!?'"()\/&+%-]*$/u, "Use plain text only.")
  .transform((d) => (d === "" ? null : d));

export const customExerciseSchema = z.object({
  name: exerciseNameSchema,
  muscle: z.enum(MUSCLE_GROUPS as unknown as [string, ...string[]], { error: "Choose a muscle group." }),
  equipment: z.enum(EQUIPMENT_LIST as unknown as [string, ...string[]], { error: "Choose the equipment." }),
  assisted: z.boolean(),
  description: exerciseDescriptionSchema,
});

export const customExerciseEditSchema = z.object({
  name: exerciseNameSchema,
  description: exerciseDescriptionSchema,
});

export const exerciseSlugSchema = z
  .string()
  .max(90)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
