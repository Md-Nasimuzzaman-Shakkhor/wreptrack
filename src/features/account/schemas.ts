import { z } from "zod";

/** The person must type the word and give their password: a borrowed or unlocked phone cannot delete an account by accident. */
export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your password.").max(200),
  confirm: z
    .string()
    .trim()
    .refine((v) => v === "DELETE", "Type DELETE in capital letters to confirm."),
});
