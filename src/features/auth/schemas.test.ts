import { describe, expect, it } from "vitest";
import {
  emailSchema,
  otpSchema,
  parseLogin,
  parseRegister,
  passwordSchema,
  setPasswordSchema,
  usernameSchema,
} from "./schemas";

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

describe("emailSchema", () => {
  it("trims and lower-cases", () => {
    expect(emailSchema.parse("  Rahim.Khan@Gmail.COM ")).toBe("rahim.khan@gmail.com");
  });
  it.each(["", "no-at-sign", "a@", "@b.com", "two words@x.com", `${"a".repeat(250)}@x.com`])(
    "rejects %j",
    (e) => {
      expect(emailSchema.safeParse(e).success).toBe(false);
    },
  );
});

describe("otpSchema", () => {
  it("accepts 6 to 8 digits and nothing else", () => {
    expect(otpSchema.safeParse("123456").success).toBe(true);
    expect(otpSchema.safeParse(" 12345678 ").success).toBe(true);
    expect(otpSchema.safeParse("12345").success).toBe(false);
    expect(otpSchema.safeParse("123456789").success).toBe(false);
    expect(otpSchema.safeParse("12345a").success).toBe(false);
  });
});

describe("parseRegister", () => {
  it("normalises the email and trims the name", () => {
    const r = parseRegister({ displayName: " Rahim ", username: "rahim_07", email: " Rahim@Gmail.com " });
    expect(r).toEqual({
      ok: true,
      data: { displayName: "Rahim", username: "rahim_07", email: "rahim@gmail.com" },
    });
  });
  it("reports every invalid field at once", () => {
    const r = parseRegister({ displayName: "", username: "ab", email: "nope" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["displayName", "email", "username"]);
  });
  it("asks for an email when it is empty", () => {
    const r = parseRegister({ displayName: "Rahim", username: "rahim_07", email: "  " });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.email).toBe("Enter your email address.");
  });
});

describe("parseLogin / setPasswordSchema", () => {
  it("requires a password on login", () => {
    const r = parseLogin({ email: "rahim@gmail.com", password: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.password).toBeTruthy();
  });
  it("accepts a valid login", () => {
    expect(parseLogin({ email: "Rahim@Gmail.com", password: "x" })).toEqual({
      ok: true,
      data: { email: "rahim@gmail.com", password: "x" },
    });
  });
  it("requires matching passwords", () => {
    expect(setPasswordSchema.safeParse({ password: "Strong123", confirm: "Strong124" }).success).toBe(false);
    expect(setPasswordSchema.safeParse({ password: "Strong123", confirm: "Strong123" }).success).toBe(true);
  });
});
