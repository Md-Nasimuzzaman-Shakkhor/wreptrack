import { describe, expect, it } from "vitest";
import { describeChange, formatDay, formatNumber, formatWeight, fromKg, parseWeight, toKg } from "./weight";

describe("parseWeight", () => {
  it("accepts whole, decimal and comma-decimal numbers", () => {
    expect(parseWeight("55")).toBe(55);
    expect(parseWeight("47.5")).toBe(47.5);
    expect(parseWeight("47,5")).toBe(47.5);
    expect(parseWeight("  12.25 ")).toBe(12.25);
    expect(parseWeight("0")).toBe(0);
  });
  it("rejects anything that is not a plain weight", () => {
    for (const bad of [
      "",
      " ",
      "abc",
      "-5",
      "5kg",
      "1e3",
      "12.345",
      "2000.5",
      "10000",
      "1,000",
      "5..5",
      "Infinity",
      "NaN",
      "0x10",
    ]) {
      expect(parseWeight(bad), bad).toBeNull();
    }
  });
  it("allows the maximum", () => {
    expect(parseWeight("2000")).toBe(2000);
  });
});

describe("unit conversion", () => {
  it("matches the database rounding", () => {
    expect(toKg(100, "kg")).toBe(100);
    expect(toKg(100, "lb")).toBe(45.359);
    expect(toKg(0, "lb")).toBe(0);
    expect(toKg(2000, "lb")).toBe(907.185);
  });
  it("round-trips kg to lb closely", () => {
    expect(fromKg(45.359, "lb")).toBeCloseTo(100, 2);
    expect(fromKg(50, "kg")).toBe(50);
  });
  it("formats without trailing zeros", () => {
    expect(formatNumber(55)).toBe("55");
    expect(formatNumber(47.5)).toBe("47.5");
    expect(formatNumber(12.25)).toBe("12.25");
    expect(formatNumber(2.3333)).toBe("2.33");
    expect(formatWeight(55, "kg")).toBe("55 kg");
  });
});

describe("describeChange", () => {
  const base = { unit: "kg" as const, convention: "machine_stack" as const };
  it("shows an increase as better", () => {
    const c = describeChange({ ...base, prevKg: 50, curKg: 55 });
    expect(c).toMatchObject({ symbol: "▲", amount: "+5 kg", better: true });
  });
  it("shows a decrease honestly, never hidden", () => {
    const c = describeChange({ ...base, prevKg: 55, curKg: 52.5 });
    expect(c).toMatchObject({ symbol: "▼", amount: "−2.5 kg", better: false });
  });
  it("shows no change", () => {
    const c = describeChange({ ...base, prevKg: 50, curKg: 50 });
    expect(c).toMatchObject({ symbol: "=", better: null });
  });
  it("treats assisted exercises the other way round (lower is better)", () => {
    const down = describeChange({ unit: "kg", convention: "assistance", prevKg: 30, curKg: 25 });
    expect(down).toMatchObject({ symbol: "▼", amount: "−5 kg", better: true });
    expect(down.text).toMatch(/less assistance/i);
    const up = describeChange({ unit: "kg", convention: "assistance", prevKg: 25, curKg: 30 });
    expect(up).toMatchObject({ symbol: "▲", better: false });
  });
  it("compares across units through kilograms and shows the difference in the chosen unit", () => {
    // previous 100 lb session (45.359 kg) vs today 50 kg shown in kg
    const c = describeChange({ ...base, prevKg: toKg(100, "lb"), curKg: 50 });
    expect(c.amount).toBe("+4.64 kg");
    // same data shown in lb
    const l = describeChange({ unit: "lb", convention: "machine_stack", prevKg: toKg(100, "lb"), curKg: 50 });
    expect(l.amount).toBe("+10.23 lb");
  });
  it("ignores floating-point dust", () => {
    expect(describeChange({ ...base, prevKg: 0.1 + 0.2, curKg: 0.3 }).symbol).toBe("=");
  });
});

describe("formatDay", () => {
  it("formats an ISO date without time zones", () => {
    expect(formatDay("2026-12-10")).toBe("10 Dec");
    expect(formatDay("2026-01-05")).toBe("5 Jan");
    expect(formatDay("nonsense")).toBe("nonsense");
  });
});
