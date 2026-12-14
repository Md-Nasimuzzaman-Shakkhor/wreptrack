import { describe, expect, it } from "vitest";
import { hasRecentOtp } from "./recent-otp";

const NOW = 1_800_000_000_000;
const sec = (msAgo: number) => Math.floor((NOW - msAgo) / 1000);

describe("hasRecentOtp", () => {
  it("accepts a code sign-in from a minute ago", () => {
    expect(hasRecentOtp([{ method: "otp", timestamp: sec(60_000) }], NOW)).toBe(true);
  });
  it("refuses a code sign-in older than 15 minutes", () => {
    expect(hasRecentOtp([{ method: "otp", timestamp: sec(16 * 60_000) }], NOW)).toBe(false);
  });
  it("refuses a password sign-in (a borrowed or old session)", () => {
    expect(hasRecentOtp([{ method: "password", timestamp: sec(1000) }], NOW)).toBe(false);
  });
  it("finds the code entry among several", () => {
    expect(
      hasRecentOtp(
        [
          { method: "password", timestamp: sec(86_400_000) },
          { method: "otp", timestamp: sec(30_000) },
        ],
        NOW,
      ),
    ).toBe(true);
  });
  it("refuses a timestamp from the future", () => {
    expect(hasRecentOtp([{ method: "otp", timestamp: sec(-10 * 60_000) }], NOW)).toBe(false);
  });
  it("refuses missing, malformed or non-array input", () => {
    for (const bad of [
      undefined,
      null,
      "otp",
      5,
      {},
      [null],
      [{}],
      [{ method: "otp" }],
      [{ method: 5, timestamp: 1 }],
      [{ method: "otp", timestamp: "x" }],
      [{ method: "otp", timestamp: NaN }],
    ])
      expect(hasRecentOtp(bad, NOW)).toBe(false);
  });
});
