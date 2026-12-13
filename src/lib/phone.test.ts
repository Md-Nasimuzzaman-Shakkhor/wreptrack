import { describe, expect, it } from "vitest";
import { maskPhone, normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it("accepts a Bangladesh mobile typed with the leading 0", () => {
    expect(normalizePhone("BD", "01712345678")).toBe("+8801712345678");
  });
  it("accepts spaces, dashes and the country code typed again", () => {
    expect(normalizePhone("BD", "01712-345 678")).toBe("+8801712345678");
    expect(normalizePhone("BD", "8801712345678")).toBe("+8801712345678");
  });
  it("accepts a number without the leading 0", () => {
    expect(normalizePhone("BD", "1712345678")).toBe("+8801712345678");
  });
  it("rejects invalid Bangladesh numbers", () => {
    expect(normalizePhone("BD", "0212345678")).toBeNull(); // not a mobile prefix
    expect(normalizePhone("BD", "017123")).toBeNull(); // too short
    expect(normalizePhone("BD", "abc")).toBeNull();
    expect(normalizePhone("BD", "")).toBeNull();
  });
  it("rejects unknown countries", () => {
    expect(normalizePhone("XX", "1712345678")).toBeNull();
  });
  it("handles other countries", () => {
    expect(normalizePhone("IN", "9876543210")).toBe("+919876543210");
    expect(normalizePhone("GB", "07911123456")).toBe("+447911123456");
  });
});

describe("maskPhone", () => {
  it("never reveals the middle digits", () => {
    const masked = maskPhone("+8801712345678");
    expect(masked).not.toContain("12345");
    expect(masked.endsWith("678")).toBe(true);
  });
});
