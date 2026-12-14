import { describe, expect, it } from "vitest";
import { isNewBest, latestProgression, recentRecords, type RecentRow } from "./progress";

let n = 0;
const row = (o: Partial<RecentRow> = {}): RecentRow => ({
  sessionId: "s1",
  sessionDate: "2026-12-13",
  exerciseId: `e${n++}`,
  slug: "lat-pulldown",
  name: "Lat Pulldown",
  muscle: "back",
  art: null,
  convention: "machine_stack",
  weight: 55,
  unit: "kg",
  weightKg: 55,
  previousKg: 50,
  priorBestKg: 50,
  ...o,
});

describe("isNewBest", () => {
  it("is true only when the weight strictly beats every earlier workout", () => {
    expect(isNewBest(row())).toBe(true);
    expect(isNewBest(row({ weightKg: 50 }))).toBe(false); // equal is not a record
    expect(isNewBest(row({ weightKg: 45 }))).toBe(false);
  });

  it("the first time is a baseline, not a record", () => {
    expect(isNewBest(row({ priorBestKg: null, previousKg: null }))).toBe(false);
  });

  it("a lighter workout after a heavier best is not a record, even if it beats the previous one", () => {
    expect(isNewBest(row({ weightKg: 52, previousKg: 45, priorBestKg: 60 }))).toBe(false);
  });

  it("assisted exercises: LOWER assistance is the record", () => {
    expect(isNewBest(row({ convention: "assistance", weightKg: 25, previousKg: 35, priorBestKg: 30 }))).toBe(
      true,
    );
    expect(isNewBest(row({ convention: "assistance", weightKg: 40, previousKg: 35, priorBestKg: 30 }))).toBe(
      false,
    );
  });

  it("compares in kilograms, so a pound entry that is lighter in kg is not a record", () => {
    expect(isNewBest(row({ weight: 120, unit: "lb", weightKg: 54.431, priorBestKg: 55 }))).toBe(false);
    expect(isNewBest(row({ weight: 130, unit: "lb", weightKg: 58.967, priorBestKg: 55 }))).toBe(true);
  });
});

describe("recentRecords", () => {
  it("keeps only records, keeps the order, and respects the limit", () => {
    const rows = [
      row({ name: "A" }),
      row({ name: "B", weightKg: 40, priorBestKg: 50 }),
      row({ name: "C" }),
      row({ name: "D" }),
    ];
    expect(recentRecords(rows, 2).map((r) => r.name)).toEqual(["A", "C"]);
    expect(recentRecords([], 5)).toEqual([]);
    expect(recentRecords(rows, 0)).toEqual([]);
  });
});

describe("latestProgression", () => {
  it("is null when there are no recent workouts", () => {
    expect(latestProgression([])).toBeNull();
  });

  it("uses only the newest workout and compares each exercise with the one before it", () => {
    const rows = [
      row({ sessionId: "new", name: "Lat Pulldown", weightKg: 55, previousKg: 50 }),
      row({ sessionId: "new", name: "Row", weightKg: 40, previousKg: 45 }),
      row({ sessionId: "new", name: "Curl", weightKg: 12, previousKg: null, priorBestKg: null }),
      row({ sessionId: "old", name: "Old", weightKg: 99, previousKg: 90 }),
    ];
    const p = latestProgression(rows)!;
    expect(p.sessionId).toBe("new");
    expect(p.items.map((i) => i.row.name)).toEqual(["Lat Pulldown", "Row", "Curl"]);
    expect(p.items[0].change?.symbol).toBe("▲");
    expect(p.items[0].change?.amount).toBe("+5 kg");
    expect(p.items[1].change?.symbol).toBe("▼"); // a reduced weight is shown, never hidden
    expect(p.items[1].change?.amount).toBe("−5 kg");
    expect(p.items[2].change).toBeNull(); // first time
    expect(p.hidden).toBe(0);
  });

  it("assisted wording is inverted and a long workout reports how many are not shown", () => {
    const rows = Array.from({ length: 8 }, (_, i) =>
      row({ sessionId: "s", name: `Ex ${i}`, convention: "assistance", weightKg: 25, previousKg: 35 }),
    );
    const p = latestProgression(rows, 6)!;
    expect(p.items).toHaveLength(6);
    expect(p.hidden).toBe(2);
    expect(p.items[0].change?.text).toContain("Less assistance");
    expect(p.items[0].change?.better).toBe(true);
  });

  it("shows pounds the way the person typed them", () => {
    const p = latestProgression([row({ weight: 130, unit: "lb", weightKg: 58.967, previousKg: 54.431 })])!;
    expect(p.items[0].change?.amount).toBe("+10 lb");
  });
});
