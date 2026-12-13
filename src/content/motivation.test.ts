import { describe, expect, it } from "vitest";
import {
  PAGE_MOTIVATION,
  ROTATING_MOTIVATION,
  getPageMotivation,
  pickRotatingMotivation,
} from "./motivation";

describe("motivation content", () => {
  it("has a line for every main page", () => {
    for (const page of [
      "login",
      "register",
      "home",
      "workout",
      "exercise",
      "progress",
      "friends",
      "profile",
    ] as const) {
      expect(getPageMotivation(page).length).toBeGreaterThan(5);
    }
  });
  it("keeps page lines short enough for a 360px screen", () => {
    for (const line of Object.values(PAGE_MOTIVATION)) expect(line.length).toBeLessThanOrEqual(48);
  });
  it("rotation is deterministic and safe for negative or large seeds", () => {
    expect(pickRotatingMotivation(3)).toBe(pickRotatingMotivation(3));
    expect(ROTATING_MOTIVATION).toContain(pickRotatingMotivation(-7));
    expect(ROTATING_MOTIVATION).toContain(pickRotatingMotivation(10 ** 12));
  });
});
