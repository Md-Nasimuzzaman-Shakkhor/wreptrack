import { describe, expect, it } from "vitest";
import { deleteAccountSchema } from "./schemas";

describe("deleteAccountSchema", () => {
  it("accepts the password and the word DELETE", () => {
    expect(deleteAccountSchema.safeParse({ password: "x", confirm: "DELETE" }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ password: "x", confirm: "  DELETE " }).success).toBe(true);
  });
  it("refuses a missing password", () => {
    expect(deleteAccountSchema.safeParse({ password: "", confirm: "DELETE" }).success).toBe(false);
  });
  it("refuses anything but the exact word", () => {
    for (const c of ["", "delete", "Delete", "DELET", "DELETE ME", "yes"])
      expect(deleteAccountSchema.safeParse({ password: "x", confirm: c }).success, c).toBe(false);
  });
});
