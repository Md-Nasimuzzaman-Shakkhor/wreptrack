import { z } from "zod";

export const gymRequestSchema = z.object({
  name: z.string().trim().min(2, "Enter the gym's name.").max(80, "Keep it under 80 characters."),
  city: z.string().trim().min(2, "Enter the city.").max(60, "Keep it under 60 characters."),
  area: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => v || undefined),
  location: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => v || undefined),
});

export const preferencesSchema = z.object({
  weeklyTarget: z.coerce.number().int().min(1, "Pick a weekly goal.").max(7),
  weightUnit: z.enum(["kg", "lb"]),
});

const visibility = z.enum(["private", "friends", "public"]);
export const privacySchema = z.object({
  activityVisibility: visibility,
  weightsVisibility: visibility,
  chartsVisibility: visibility,
  gymDiscoverable: z.boolean(),
  phoneDiscoverable: z.boolean(),
});

export const uuidSchema = z.uuid();

/** Strips characters that have special meaning in PostgREST filters. Search text only. */
export function sanitizeSearch(q: string): string {
  return q
    .replace(/[^\p{L}\p{N} .'-]/gu, "")
    .trim()
    .slice(0, 60);
}
