import { z } from "zod";

export const uuidSchema = z.uuid();
export const visibilitySchema = z.enum(["private", "friends", "public"]);

export const privacySettingsSchema = z.object({
  profileVisibility: visibilitySchema,
  activityVisibility: visibilitySchema,
  weightsVisibility: visibilitySchema,
  chartsVisibility: visibilitySchema,
  gymDiscoverable: z.boolean(),
});
export type PrivacySettings = z.infer<typeof privacySettingsSchema>;

export const answerSchema = z.enum(["accept", "decline"]);

/**
 * What a member search may contain: letters, digits, underscore and hyphen (usernames and WRepCheck IDs only).
 * Anything else is dropped, so odd text can never reach the database as a pattern.
 */
export function sanitizeMemberSearch(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFKC")
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, 40);
}
