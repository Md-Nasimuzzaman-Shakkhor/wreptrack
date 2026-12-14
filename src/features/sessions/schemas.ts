import { z } from "zod";

export const uuidSchema = z.uuid();
export const unitSchema = z.enum(["kg", "lb"]);

/** The browser sends its local calendar date; a malformed one falls back to the server's date. */
export const localDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (s) =>
      !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s),
  );

export const slugParamSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(90);
