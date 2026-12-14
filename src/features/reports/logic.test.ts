import { describe, expect, it } from "vitest";
import type { RecentRow } from "@/features/home/progress";
import {
  buildMonthReport,
  compareWithLast,
  buildWeeks,
  exerciseSummaries,
  lastOfMonth,
  mostFrequentWorkout,
  parseMonthParam,
  sessionRange,
  statusCounts,
  weekSummary,
  type ReportSession,
} from "./logic";

let n = 0;
const row = (o: Partial<RecentRow> = {}): RecentRow => ({
  sessionId: `s${n++}`,
  sessionDate: "2026-12-10",
  exerciseId: "lat",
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
const ses = (date: string, title = "Pull Day", id = `x${n++}`): ReportSession => ({
  id,
  date,
  title,
  exercises: 3,
});

describe("month parameter", () => {
  it("accepts a real past or current month and falls back for anything else", () => {
    expect(parseMonthParam("2026-11", "2026-12-15")).toBe("2026-11");
    expect(parseMonthParam("2026-12", "2026-12-15")).toBe("2026-12");
    expect(parseMonthParam(undefined, "2026-12-15")).toBe("2026-12");
    expect(parseMonthParam("2027-01", "2026-12-15")).toBe("2026-12"); // the future
    expect(parseMonthParam("2019-12", "2026-12-15")).toBe("2026-12"); // before the app existed
    for (const bad of ["2026-13", "2026-00", "202612", "abc", "2026-1", "'; drop table"]) {
      expect(parseMonthParam(bad, "2026-12-15")).toBe("2026-12");
    }
  });

  it("finds the month's last day and the whole weeks around it", () => {
    expect(lastOfMonth("2026-12")).toBe("2026-12-31");
    expect(lastOfMonth("2028-02")).toBe("2028-02-29");
    expect(sessionRange("2026-12")).toEqual({ from: "2026-11-30", to: "2027-01-03" });
  });
});

describe("weeks", () => {
  const dates = ["2026-11-30", "2026-12-01", "2026-12-03", "2026-12-08", "2026-12-14", "2026-12-15"];

  it("counts whole Monday–Sunday weeks (a week may start in the month before)", () => {
    const w = buildWeeks(dates, "2026-12", "2026-12-31", 3);
    expect(w[0]).toMatchObject({
      start: "2026-11-30",
      end: "2026-12-06",
      count: 3,
      percent: 100,
      metTarget: true,
    });
    expect(w[1]).toMatchObject({ start: "2026-12-07", count: 1, percent: 33, metTarget: false });
    expect(w[2]).toMatchObject({ start: "2026-12-14", count: 2, percent: 67 });
  });

  it("leaves out weeks that have not started and never averages the week in progress", () => {
    const w = buildWeeks(dates, "2026-12", "2026-12-16", 3); // Wednesday 16 Dec
    expect(w.map((x) => x.start)).toEqual(["2026-11-30", "2026-12-07", "2026-12-14"]);
    expect(w[2].state).toBe("current");
    const s = weekSummary(w);
    expect(s.finished).toBe(2);
    expect(s.average).toBe(67); // (100 + 33) / 2, the running week is not included
    expect(s.onTarget).toBe(1);
  });

  it("has no average (not a fake 0) when no week has finished yet", () => {
    const w = buildWeeks(["2026-12-01"], "2026-12", "2026-12-02", 3);
    expect(w).toHaveLength(1);
    expect(w[0].state).toBe("current");
    expect(weekSummary(w)).toEqual({ average: null, onTarget: 0, finished: 0 });
  });

  it("a finished week with no workouts really is 0% (that is data, not a failure)", () => {
    const w = buildWeeks([], "2026-11", "2026-12-15", 3);
    expect(w.every((x) => x.percent === 0 && x.state === "finished")).toBe(true);
    expect(weekSummary(w).average).toBe(0);
  });

  it("never divides by a missing target", () => {
    const w = buildWeeks(["2026-12-01"], "2026-12", "2026-12-31", 0);
    expect(w[0].percent).toBe(0);
    expect(w[0].metTarget).toBe(false);
  });
});

describe("most frequent workout", () => {
  it("picks the most done, ignoring case and spaces", () => {
    const r = mostFrequentWorkout([
      ses("2026-12-01", "Pull Day"),
      ses("2026-12-02", "legs"),
      ses("2026-12-03", " pull day "),
    ]);
    expect(r).toEqual({ title: "pull day", count: 2 });
  });

  it("breaks a tie with the one done most recently, and is null when there are no workouts", () => {
    expect(mostFrequentWorkout([ses("2026-12-01", "A"), ses("2026-12-05", "B")])).toEqual({
      title: "B",
      count: 1,
    });
    expect(mostFrequentWorkout([])).toBeNull();
  });
});

describe("exercise summaries", () => {
  it("compares the last record of the month with the last weight before the month", () => {
    // newest first, as the database returns them: 12 Dec 57.5, 5 Dec 55 (previous before the month was 50)
    const rows = [
      row({ sessionDate: "2026-12-12", weight: 57.5, weightKg: 57.5, previousKg: 55, priorBestKg: 55 }),
      row({ sessionDate: "2026-12-05", weight: 55, weightKg: 55, previousKg: 50, priorBestKg: 50 }),
    ];
    const [s] = exerciseSummaries(rows);
    expect(s.count).toBe(2);
    expect(s.startKg).toBe(50);
    expect(s.last.weightKg).toBe(57.5);
    expect(s.best.weightKg).toBe(57.5);
    expect(s.change?.amount).toBe("+7.5 kg");
    expect(s.status).toBe("improved");
  });

  it("a reduced weight is reported as reduced with its exact difference, and the best stays visible", () => {
    const rows = [
      row({ sessionDate: "2026-12-12", weight: 45, weightKg: 45, previousKg: 60, priorBestKg: 60 }),
      row({ sessionDate: "2026-12-05", weight: 60, weightKg: 60, previousKg: 55, priorBestKg: 55 }),
    ];
    const [s] = exerciseSummaries(rows);
    expect(s.status).toBe("reduced");
    expect(s.change?.amount).toBe("−10 kg"); // 45 against the 55 before the month
    expect(s.best.weightKg).toBe(60);
  });

  it("same weight is unchanged and the first time ever is new (not compared with anything)", () => {
    expect(exerciseSummaries([row({ weightKg: 50, weight: 50, previousKg: 50 })])[0].status).toBe(
      "unchanged",
    );
    const first = exerciseSummaries([row({ previousKg: null, priorBestKg: null })])[0];
    expect(first.status).toBe("new");
    expect(first.change).toBeNull();
    expect(first.startKg).toBeNull();
  });

  it("assisted exercises: LESS assistance is improved and the lowest weight is the best", () => {
    const rows = [
      row({
        convention: "assistance",
        sessionDate: "2026-12-12",
        weight: 25,
        weightKg: 25,
        previousKg: 30,
        priorBestKg: 30,
      }),
      row({
        convention: "assistance",
        sessionDate: "2026-12-05",
        weight: 30,
        weightKg: 30,
        previousKg: 35,
        priorBestKg: 35,
      }),
    ];
    const [s] = exerciseSummaries(rows);
    expect(s.status).toBe("improved");
    expect(s.best.weightKg).toBe(25);
    expect(s.change?.text).toContain("Less assistance");
  });

  it("keeps different exercises apart, most-done first, and compares in kilograms for pounds", () => {
    const rows = [
      row({
        exerciseId: "a",
        name: "Alpha",
        sessionDate: "2026-12-12",
        weight: 130,
        unit: "lb",
        weightKg: 58.967,
        previousKg: 54.431,
      }),
      row({ exerciseId: "b", name: "Beta", sessionDate: "2026-12-12" }),
      row({ exerciseId: "b", name: "Beta", sessionDate: "2026-12-05" }),
    ];
    const list = exerciseSummaries(rows);
    expect(list.map((x) => x.name)).toEqual(["Beta", "Alpha"]);
    expect(list[1].change?.amount).toBe("+10 lb");
  });

  it("counts statuses", () => {
    const list = exerciseSummaries([
      row({ exerciseId: "a", weightKg: 60, previousKg: 50 }),
      row({ exerciseId: "b", weightKg: 40, previousKg: 50 }),
      row({ exerciseId: "c", weightKg: 50, previousKg: 50 }),
      row({ exerciseId: "d", previousKg: null }),
    ]);
    expect(statusCounts(list)).toEqual({ improved: 1, reduced: 1, unchanged: 1, new: 1 });
  });
});

describe("buildMonthReport", () => {
  it("assembles the month from real workouts and records only", () => {
    const sessions = [
      ses("2026-11-30", "Pull Day"), // edge week: counts for that week, not for December's totals
      ses("2026-12-02", "Pull Day"),
      ses("2026-12-02", "Legs"),
      ses("2026-12-09", "Pull Day"),
    ];
    const rows = [
      row({ sessionDate: "2026-12-09", weight: 57.5, weightKg: 57.5, previousKg: 55, priorBestKg: 55 }),
      row({ sessionDate: "2026-12-02", weight: 55, weightKg: 55, previousKg: 50, priorBestKg: 50 }),
    ];
    const r = buildMonthReport({ month: "2026-12", today: "2026-12-20", target: 3, sessions, rows });
    expect(r.workouts).toBe(3);
    expect(r.trainingDays).toBe(2); // two workouts on 2 Dec count as one training day
    expect(r.mostFrequent).toEqual({ title: "Pull Day", count: 2 });
    expect(r.weeks[0].count).toBe(3); // 30 Nov, 2 Dec, 2 Dec
    expect(r.records.map((x) => x.weightKg)).toEqual([57.5, 55]);
    expect(r.sessions.map((s) => s.date)).toEqual(["2026-12-09", "2026-12-02", "2026-12-02"]);
    expect(r.counts.improved).toBe(1);
  });

  it("an empty month is all real zeros and nulls", () => {
    const r = buildMonthReport({ month: "2026-10", today: "2026-12-20", target: 3, sessions: [], rows: [] });
    expect(r).toMatchObject({
      workouts: 0,
      trainingDays: 0,
      mostFrequent: null,
      exercises: [],
      records: [],
      sessions: [],
    });
    expect(r.averageConsistency).toBe(0); // finished weeks with no workouts: a true 0
  });

  it("a month that has barely started has no average yet", () => {
    const r = buildMonthReport({
      month: "2026-12",
      today: "2026-12-02",
      target: 3,
      sessions: [ses("2026-12-01")],
      rows: [],
    });
    expect(r.averageConsistency).toBeNull();
    expect(r.finishedWeeks).toBe(0);
  });
});

describe("month-to-month comparison", () => {
  it("says more, fewer or the same, in words and symbols", () => {
    expect(compareWithLast(5, 3, "November")).toEqual({ symbol: "▲", text: "2 more than November" });
    expect(compareWithLast(2, 6, "November")).toEqual({ symbol: "▼", text: "4 fewer than November" });
    expect(compareWithLast(4, 4, "November")).toEqual({ symbol: "=", text: "Same as November" });
  });

  it("a real zero last month is a real comparison, but an unknown month gives no comparison at all", () => {
    expect(compareWithLast(3, 0, "October")).toEqual({ symbol: "▲", text: "3 more than October" });
    expect(compareWithLast(3, null, "October")).toBeNull();
  });
});
