import { describe, expect, it } from "vitest";
import { maskEmail } from "./email";

describe("maskEmail", () => {
  it("hides most of the local part but keeps the domain", () => {
    expect(maskEmail("rahim.khan@gmail.com")).toBe("ra•••@gmail.com");
  });
  it("copes with very short names", () => {
    expect(maskEmail("a@x.io")).toBe("a•••@x.io");
  });
  it("never leaks a malformed value", () => {
    expect(maskEmail("nonsense")).toBe("••••");
    expect(maskEmail("")).toBe("••••");
  });
});
