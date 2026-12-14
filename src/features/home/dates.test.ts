import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  consistencyPercent,
  countInMonth,
  countInWeek,
  localIsoDate,
  longDay,
  monthGrid,
  monthLabel,
  parseIso,
  utcIsoDate,
  weekStart,
} from "./dates";

describe("dates", () => {
  it("parses real dates only", () => {
    expect(parseIso("2026-12-14")).toEqual({ y: 2026, m: 12, d: 14 });
    expect(parseIso("2026-02-31")).toBeNull();
    expect(parseIso("nope")).toBeNull();
  });

  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29"); // leap year
  });

  it("finds Monday for every weekday (14 Dec 2026 is a Monday)", () => {
    expect(weekStart("2026-12-14")).toBe("2026-12-14");
    expect(weekStart("2026-12-16")).toBe("2026-12-14");
    expect(weekStart("2026-12-20")).toBe("2026-12-14"); // Sunday belongs to the week that started the Monday before
    expect(weekStart("2026-12-21")).toBe("2026-12-21");
    expect(weekStart("2027-01-01")).toBe("2026-12-28"); // week across the new year
  });

  it("moves between months and labels them", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-12", -12)).toBe("2025-12");
    expect(monthLabel("2026-12")).toBe("December 2026");
    expect(longDay("2026-12-13")).toBe("13 December 2026");
  });

  it("builds the December 2026 grid: Monday first, greyed days around the month", () => {
    const g = monthGrid("2026-12");
    expect(g).toHaveLength(5);
    expect(g.every((w) => w.length === 7)).toBe(true);
    expect(g[0][0]).toEqual({ date: "2026-11-30", day: 30, inMonth: false });
    expect(g[0][1]).toEqual({ date: "2026-12-01", day: 1, inMonth: true });
    expect(g[4][6]).toEqual({ date: "2027-01-03", day: 3, inMonth: false });
    expect(g.flat().filter((c) => c.inMonth)).toHaveLength(31);
  });

  it("uses as many rows as the month needs (4 to 6)", () => {
    expect(monthGrid("2027-02")).toHaveLength(4); // 1 Feb 2027 is a Monday and the month has 28 days
    expect(monthGrid("2026-12")).toHaveLength(5);
    expect(monthGrid("2026-03")).toHaveLength(6); // starts on a Sunday and has 31 days
    expect(monthGrid("2025-06")).toHaveLength(6);
  });

  it("consistency = min(done / target, 1) × 100", () => {
    expect(consistencyPercent(0, 3)).toBe(0);
    expect(consistencyPercent(2, 3)).toBe(67);
    expect(consistencyPercent(3, 3)).toBe(100);
    expect(consistencyPercent(5, 3)).toBe(100); // never above 100
    expect(consistencyPercent(2, 0)).toBe(0); // a missing target never divides by zero
    expect(consistencyPercent(-1, 3)).toBe(0);
  });

  it("counts every workout, including two on the same day, inside Monday–Sunday only", () => {
    const dates = ["2026-12-13", "2026-12-14", "2026-12-14", "2026-12-20", "2026-12-21"];
    expect(countInWeek(dates, "2026-12-16")).toBe(3); // 14, 14, 20
    expect(countInWeek(dates, "2026-12-13")).toBe(1); // the Sunday before
    expect(countInMonth(dates, "2026-12")).toBe(5);
    expect(countInMonth(dates, "2026-11")).toBe(0);
  });

  it("local and UTC dates are both plain YYYY-MM-DD", () => {
    expect(localIsoDate(new Date(2026, 11, 14, 23, 59))).toBe("2026-12-14");
    expect(utcIsoDate(new Date(Date.UTC(2026, 11, 14, 23, 59)))).toBe("2026-12-14");
  });
});
