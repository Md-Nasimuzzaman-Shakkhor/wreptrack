import { describe, expect, it } from "vitest";
import {
  filterRange,
  formatFullDay,
  markRecords,
  pickTicks,
  rangeStart,
  sortAscending,
  summarise,
  toChartData,
  yDomain,
  type HistoryPoint,
} from "./logic";

const pt = (date: string, weight: number, unit: "kg" | "lb" = "kg", id = date): HistoryPoint => ({
  sessionId: id,
  date,
  weight,
  unit,
  weightKg: unit === "lb" ? Math.round(weight * 0.45359237 * 1000) / 1000 : weight,
});

describe("rangeStart", () => {
  it("counts days back for 7d and 30d", () => {
    expect(rangeStart("7d", "2026-12-14")).toBe("2026-12-07");
    expect(rangeStart("30d", "2026-12-14")).toBe("2026-11-14");
  });
  it("counts calendar months for 3m and 6m, crossing years", () => {
    expect(rangeStart("3m", "2026-12-14")).toBe("2026-09-14");
    expect(rangeStart("6m", "2026-03-14")).toBe("2025-09-14");
  });
  it("clamps the day when the month is shorter", () => {
    expect(rangeStart("3m", "2026-05-31")).toBe("2026-02-28");
    expect(rangeStart("6m", "2024-08-31")).toBe("2024-02-29");
  });
  it("returns null (no limit) for all time and for an unknown today", () => {
    expect(rangeStart("all", "2026-12-14")).toBeNull();
    expect(rangeStart("30d", "")).toBeNull();
    expect(rangeStart("30d", "garbage")).toBeNull();
  });
});

describe("filterRange", () => {
  const pts = [pt("2026-06-01", 40), pt("2026-11-20", 45), pt("2026-12-08", 50), pt("2026-12-14", 52.5)];
  it("keeps only workouts inside the window, inclusive of the first day", () => {
    expect(filterRange(pts, "7d", "2026-12-14").map((p) => p.date)).toEqual(["2026-12-08", "2026-12-14"]);
    expect(filterRange(pts, "7d", "2026-12-15").map((p) => p.date)).toEqual(["2026-12-08", "2026-12-14"]);
    expect(filterRange(pts, "30d", "2026-12-14").map((p) => p.date)).toEqual([
      "2026-11-20",
      "2026-12-08",
      "2026-12-14",
    ]);
    expect(filterRange(pts, "6m", "2026-12-14")).toHaveLength(3); // 1 June is just over six months back
    expect(filterRange(pts, "6m", "2026-12-01")).toHaveLength(4);
  });
  it("all time keeps everything and never mutates the input", () => {
    const copy = [...pts];
    expect(filterRange(pts, "all", "2026-12-14")).toHaveLength(4);
    expect(pts).toEqual(copy);
  });
  it("can return an empty list", () => {
    expect(filterRange(pts, "7d", "2027-06-01")).toEqual([]);
  });
});

describe("sortAscending", () => {
  it("orders oldest first", () => {
    expect(sortAscending([pt("2026-12-10", 1), pt("2026-12-02", 1)]).map((p) => p.date)).toEqual([
      "2026-12-02",
      "2026-12-10",
    ]);
  });
});

describe("summarise", () => {
  it("handles no history", () => {
    expect(summarise([], "machine_stack", "kg")).toEqual({
      count: 0,
      latest: null,
      previous: null,
      change: null,
      best: null,
    });
  });
  it("one workout: a latest and a best, but no previous and no change", () => {
    const s = summarise([pt("2026-12-02", 45)], "machine_stack", "kg");
    expect(s.latest?.weight).toBe(45);
    expect(s.best?.weight).toBe(45);
    expect(s.previous).toBeNull();
    expect(s.change).toBeNull();
  });
  it("uses the spec's example history: latest 55, previous 50, +5 kg, best 55", () => {
    const pts = [
      pt("2026-12-02", 45),
      pt("2026-12-05", 47.5),
      pt("2026-12-08", 47.5),
      pt("2026-12-10", 50),
      pt("2026-12-13", 55),
    ];
    const s = summarise(pts, "machine_stack", "kg");
    expect(s.latest?.date).toBe("2026-12-13");
    expect(s.previous?.weight).toBe(50);
    expect(s.change).toMatchObject({ symbol: "▲", amount: "+5 kg", better: true });
    expect(s.best).toMatchObject({ weight: 55, date: "2026-12-13" });
  });
  it("a reduced weight stays visible as a decline and the best does not move", () => {
    const s = summarise([pt("2026-12-02", 60), pt("2026-12-09", 55)], "machine_stack", "kg");
    expect(s.change).toMatchObject({ symbol: "▼", amount: "−5 kg", better: false });
    expect(s.best?.weight).toBe(60);
  });
  it("the best is the EARLIEST workout that reached it", () => {
    const s = summarise([pt("2026-12-02", 50), pt("2026-12-05", 50)], "machine_stack", "kg");
    expect(s.best?.date).toBe("2026-12-02");
    expect(s.change?.symbol).toBe("=");
  });
  it("assisted exercises: lower is the best and lower is an improvement", () => {
    const pts = [pt("2026-12-02", 30), pt("2026-12-05", 25), pt("2026-12-09", 27.5)];
    const s = summarise(pts, "assistance", "kg");
    expect(s.best).toMatchObject({ weight: 25, date: "2026-12-05" });
    expect(s.change).toMatchObject({ symbol: "▲", better: false });
    const s2 = summarise(pts.slice(0, 2), "assistance", "kg");
    expect(s2.change).toMatchObject({ symbol: "▼", better: true });
  });
  it("added load: zero is a valid first value and 5 beats it", () => {
    const s = summarise([pt("2026-12-02", 0), pt("2026-12-09", 5)], "added_load", "kg");
    expect(s.best?.weight).toBe(5);
    expect(s.change).toMatchObject({ symbol: "▲", amount: "+5 kg" });
  });
  it("compares across units in kilograms and shows the change in the display unit", () => {
    const s = summarise([pt("2026-12-02", 100, "lb"), pt("2026-12-09", 50, "kg")], "machine_stack", "kg");
    expect(s.best?.unit).toBe("kg");
    expect(s.change?.amount).toBe("+4.64 kg");
    const lb = summarise([pt("2026-12-02", 100, "lb"), pt("2026-12-09", 50, "kg")], "machine_stack", "lb");
    expect(lb.change?.amount).toBe("+10.23 lb");
  });
});

describe("markRecords", () => {
  it("flags only workouts that beat everything before them; the first is the baseline", () => {
    const pts = [pt("a", 45), pt("b", 50), pt("c", 47.5), pt("d", 50), pt("e", 52.5)];
    expect(markRecords(pts, "machine_stack")).toEqual([false, true, false, false, true]);
  });
  it("inverts for assisted exercises", () => {
    const pts = [pt("a", 30), pt("b", 25), pt("c", 28), pt("d", 20)];
    expect(markRecords(pts, "assistance")).toEqual([false, true, false, true]);
  });
  it("handles empty and single histories", () => {
    expect(markRecords([], "machine_stack")).toEqual([]);
    expect(markRecords([pt("a", 40)], "machine_stack")).toEqual([false]);
  });
});

describe("toChartData", () => {
  it("converts to the chart unit, keeps what was typed, and marks best and latest", () => {
    const pts = [pt("2026-12-02", 100, "lb", "s1"), pt("2026-12-09", 50, "kg", "s2")];
    const data = toChartData(pts, "kg", "s2");
    expect(data[0]).toMatchObject({ value: 45.36, entered: "100 lb", isBest: false, isLatest: false });
    expect(data[1]).toMatchObject({ value: 50, entered: "50 kg", isBest: true, isLatest: true });
    expect(data[1].t - data[0].t).toBe(7 * 86_400_000);
    expect(toChartData(pts, "lb", null)[0].value).toBe(100);
  });
});

describe("yDomain", () => {
  it("leaves room above and below so the lowest weight is never clipped", () => {
    const [lo, hi] = yDomain([40, 50, 60]);
    expect(lo).toBeLessThan(40);
    expect(hi).toBeGreaterThan(60);
  });
  it("copes with a single value and with zero", () => {
    const [lo, hi] = yDomain([50]);
    expect(lo).toBeLessThan(50);
    expect(hi).toBeGreaterThan(50);
    expect(yDomain([0, 0])[0]).toBe(0);
    expect(yDomain([0, 5])[0]).toBe(0);
  });
  it("has a default for no data", () => {
    expect(yDomain([])).toEqual([0, 10]);
  });
});

describe("formatFullDay", () => {
  it("adds the year", () => {
    expect(formatFullDay("2026-12-13")).toBe("13 Dec 2026");
    expect(formatFullDay("2027-01-02")).toBe("2 Jan 2027");
    expect(formatFullDay("nonsense")).toBe("nonsense");
  });
});

describe("pickTicks", () => {
  it("keeps every date when there are few, and thins long histories to real dates incl. first and last", () => {
    expect(pickTicks([1, 2, 3])).toEqual([1, 2, 3]);
    const many = Array.from({ length: 40 }, (_, i) => i + 1);
    const t = pickTicks(many, 5);
    expect(t).toHaveLength(5);
    expect(t[0]).toBe(1);
    expect(t.at(-1)).toBe(40);
    expect(t.every((x) => many.includes(x))).toBe(true);
    expect(pickTicks([5, 5, 5])).toEqual([5]);
  });
});
