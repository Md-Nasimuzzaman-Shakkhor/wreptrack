import { describe, expect, it } from "vitest";
import { parseLogin, parseRegister, passwordSchema, setPasswordSchema, usernameSchema } from "./schemas";

describe("usernameSchema", () => {
  it("accepts valid usernames", () => {
    expect(usernameSchema.safeParse("rahim_07").success).toBe(true);
  });
  it.each(["ab", "has space", "bad-dash", "waytoolongusername_over20chars", "ম্যান"])("rejects %s", (u) => {
    expect(usernameSchema.safeParse(u).success).toBe(false);
  });
  it("rejects reserved names in any case", () => {
    expect(usernameSchema.safeParse("Admin").success).toBe(false);
    expect(usernameSchema.safeParse("WRepTrack").success).toBe(false);
  });
});

describe("passwordSchema", () => {
  it("needs length, a letter and a number", () => {
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("onlyletters").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(false);
    expect(passwordSchema.safeParse("Strong123").success).toBe(true);
  });
  it("caps at 72 characters (bcrypt limit)", () => {
    expect(passwordSchema.safeParse("a1".repeat(37)).success).toBe(false);
  });
});

describe("parseRegister", () => {
  it("normalises the phone number and trims the name", () => {
    const r = parseRegister({
      displayName: " Rahim ",
      username: "rahim_07",
      country: "BD",
      phone: "01712345678",
    });
    expect(r).toEqual({
      ok: true,
      data: { displayName: "Rahim", username: "rahim_07", phone: "+8801712345678" },
    });
  });
  it("reports every invalid field at once", () => {
    const r = parseRegister({ displayName: "", username: "ab", country: "BD", phone: "123" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["displayName", "phone", "username"]);
  });
});

describe("parseLogin / setPasswordSchema", () => {
  it("requires a password on login", () => {
    const r = parseLogin({ country: "BD", phone: "01712345678", password: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.password).toBeTruthy();
  });
  it("accepts a valid login", () => {
    expect(parseLogin({ country: "BD", phone: "01712345678", password: "x" })).toEqual({
      ok: true,
      data: { phone: "+8801712345678", password: "x" },
    });
  });
  it("requires matching passwords", () => {
    expect(setPasswordSchema.safeParse({ password: "Strong123", confirm: "Strong124" }).success).toBe(false);
    expect(setPasswordSchema.safeParse({ password: "Strong123", confirm: "Strong123" }).success).toBe(true);
  });
});
