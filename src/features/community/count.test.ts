import { describe, expect, it } from "vitest";
import { parseCount } from "./count";

describe("parseCount", () => {
  it("accepts real counts, including a genuine zero", () => {
    expect(parseCount(1284)).toBe(1284);
    expect(parseCount(0)).toBe(0);
    expect(parseCount("42")).toBe(42); // bigint can arrive as text
  });

  it("returns null for anything that is not a sound count (never a fake number)", () => {
    for (const bad of [null, undefined, "", "abc", -1, 1.5, Number.NaN, Infinity, {}, [], true]) {
      expect(parseCount(bad)).toBeNull();
    }
  });
});
