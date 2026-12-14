import { describe, expect, it } from "vitest";
import {
  compareBest,
  mergeSeries,
  rankLeaderboard,
  relativeDay,
  safeReturnPath,
  withResult,
  type LeaderboardRow,
} from "./logic";
import { sanitizeMemberSearch, privacySettingsSchema } from "./schemas";

const row = (o: Partial<LeaderboardRow> & { username: string }): LeaderboardRow => ({
  userId: o.username,
  displayName: o.username,
  avatarPath: null,
  isMe: false,
  completed: 0,
  target: 4,
  ...o,
});

describe("weekly leaderboard", () => {
  it("ranks by consistency, never by how many workouts or any weight", () => {
    const r = rankLeaderboard([
      row({ username: "heavy", completed: 6, target: 12 }), // 50 %
      row({ username: "steady", completed: 3, target: 3 }), // 100 %
      row({ username: "half", completed: 2, target: 4 }), // 50 %
    ]);
    expect(r.map((x) => x.username)).toEqual(["steady", "heavy", "half"]);
    expect(r.map((x) => x.percent)).toEqual([100, 50, 50]);
  });

  it("caps at 100 % so doing more than the target does not jump ahead", () => {
    const r = rankLeaderboard([
      row({ username: "a", completed: 7, target: 3 }),
      row({ username: "b", completed: 3, target: 3 }),
    ]);
    expect(r.map((x) => x.percent)).toEqual([100, 100]);
    expect(r.map((x) => x.rank)).toEqual([1, 1]);
  });

  it("ties share a rank and the next rank skips (1, 1, 3)", () => {
    const r = rankLeaderboard([
      row({ username: "a", completed: 4 }),
      row({ username: "b", completed: 4 }),
      row({ username: "c", completed: 1 }),
    ]);
    expect(r.map((x) => x.rank)).toEqual([1, 1, 3]);
  });

  it("inside a tie, more workouts first, then name, so the order is stable", () => {
    const r = rankLeaderboard([
      row({ username: "zed", completed: 3, target: 3 }),
      row({ username: "amy", completed: 5, target: 5 }),
      row({ username: "bob", completed: 3, target: 3 }),
    ]);
    expect(r.map((x) => x.username)).toEqual(["amy", "bob", "zed"]);
  });

  it("a person with no workouts is a real 0 %, and a missing target never divides by zero", () => {
    const r = rankLeaderboard([
      row({ username: "idle", completed: 0 }),
      row({ username: "odd", completed: 2, target: 0 }),
    ]);
    expect(r.every((x) => x.percent === 0)).toBe(true);
  });

  it("keeps who is me", () => {
    expect(
      rankLeaderboard([row({ username: "me", isMe: true }), row({ username: "x" })]).find((x) => x.isMe)
        ?.username,
    ).toBe("me");
    expect(rankLeaderboard([])).toEqual([]);
  });
});

describe("feed wording", () => {
  it("says Today, Yesterday or the date, and never 'in the future'", () => {
    expect(relativeDay("2026-12-15", "2026-12-15")).toBe("Today");
    expect(relativeDay("2026-12-16", "2026-12-15")).toBe("Today");
    expect(relativeDay("2026-12-14", "2026-12-15")).toBe("Yesterday");
    expect(relativeDay("2026-12-10", "2026-12-15")).toBe("10 Dec");
    expect(relativeDay("2026-12-31", "2027-01-01")).toBe("Yesterday");
  });
});

describe("comparing best weights", () => {
  const base = { unit: "kg" as const, convention: "machine_stack" as const };
  it("says who lifts more, in words and a symbol", () => {
    expect(compareBest({ ...base, mineKg: 62.5, theirKg: 55 })).toMatchObject({
      symbol: "▲",
      amount: "7.5 kg",
      text: "You lift 7.5 kg more",
      ahead: true,
    });
    expect(compareBest({ ...base, mineKg: 50, theirKg: 55 })).toMatchObject({
      symbol: "▼",
      text: "They lift 5 kg more",
      ahead: false,
    });
    expect(compareBest({ ...base, mineKg: 55, theirKg: 55 })).toMatchObject({ symbol: "=", ahead: null });
  });

  it("assisted exercises: LESS assistance is ahead", () => {
    const a = { unit: "kg" as const, convention: "assistance" as const };
    expect(compareBest({ ...a, mineKg: 25, theirKg: 30 })).toMatchObject({
      symbol: "▲",
      text: "You use 5 kg less assistance",
      ahead: true,
    });
    expect(compareBest({ ...a, mineKg: 35, theirKg: 30 })).toMatchObject({
      symbol: "▼",
      text: "They use 5 kg less assistance",
      ahead: false,
    });
  });

  it("works in kilograms and shows the result in my unit (pounds)", () => {
    // 100 lb = 45.359 kg against 50 kg: 4.641 kg = 10.23 lb
    const c = compareBest({ unit: "lb", convention: "total_with_bar", mineKg: 50, theirKg: 45.359 });
    expect(c.amount).toBe("10.23 lb");
    expect(c.symbol).toBe("▲");
  });

  it("a difference smaller than half a hundredth counts as level", () => {
    expect(compareBest({ ...base, mineKg: 55.001, theirKg: 55 }).symbol).toBe("=");
  });
});

describe("search text", () => {
  it("keeps only username / WRepCheck characters and a sane length", () => {
    expect(sanitizeMemberSearch("  Rahim_99 ")).toBe("Rahim_99");
    expect(sanitizeMemberSearch("WRC-7X4K2P8Q")).toBe("WRC-7X4K2P8Q");
    expect(sanitizeMemberSearch("a%b_c\\d'; drop table--")).toBe("ab_cddroptable--");
    expect(sanitizeMemberSearch("x".repeat(100))).toHaveLength(40);
    expect(sanitizeMemberSearch(undefined)).toBe("");
    expect(sanitizeMemberSearch(["a"])).toBe("");
  });
});

describe("safe return paths", () => {
  it("accepts only our own Friends and privacy pages", () => {
    const id = "3f2b8c1e-aaaa-4bbb-8ccc-1234567890ab";
    for (const ok of [
      "/friends",
      "/friends?tab=people&q=rahim",
      `/friends/${id}`,
      `/friends/${id}/compare?exercise=lat-pulldown`,
      "/profile/privacy",
    ]) {
      expect(safeReturnPath(ok)).toBe(ok);
    }
    for (const bad of [
      "https://evil.com",
      "//evil.com",
      "/\\evil.com",
      "/home",
      "/friends/../home",
      "javascript:alert(1)",
      "/friends?x=<script>",
      "",
      null,
      undefined,
      42,
      "/friends".padEnd(300, "a"),
    ]) {
      expect(safeReturnPath(bad)).toBe("/friends");
    }
    expect(safeReturnPath("nope", "/profile/privacy")).toBe("/profile/privacy");
  });

  it("adds one result and replaces an old one", () => {
    expect(withResult("/friends?tab=people&q=ab", "notice", "sent")).toBe(
      "/friends?tab=people&q=ab&notice=sent",
    );
    expect(withResult("/friends?notice=sent&q=ab", "error", "limit")).toBe("/friends?q=ab&error=limit");
    expect(withResult("/friends", "notice", "removed")).toBe("/friends?notice=removed");
  });
});

describe("privacy settings", () => {
  const ok = {
    profileVisibility: "friends",
    activityVisibility: "friends",
    weightsVisibility: "private",
    chartsVisibility: "private",
    gymDiscoverable: false,
  };
  it("accepts the three levels and a yes/no for the gym", () => {
    expect(privacySettingsSchema.safeParse(ok).success).toBe(true);
    expect(
      privacySettingsSchema.safeParse({ ...ok, weightsVisibility: "public", gymDiscoverable: true }).success,
    ).toBe(true);
  });
  it("refuses anything else", () => {
    expect(privacySettingsSchema.safeParse({ ...ok, weightsVisibility: "everyone" }).success).toBe(false);
    expect(privacySettingsSchema.safeParse({ ...ok, gymDiscoverable: "yes" }).success).toBe(false);
    expect(privacySettingsSchema.safeParse({ ...ok, chartsVisibility: undefined }).success).toBe(false);
  });
});

describe("comparison chart data", () => {
  it("puts both people on one time axis, oldest first, in my unit", () => {
    const d = mergeSeries(
      [
        { date: "2026-12-10", weightKg: 50 },
        { date: "2026-12-14", weightKg: 55 },
      ],
      [{ date: "2026-12-12", weightKg: 60 }],
      "kg",
    );
    expect(d.map((x) => [x.date, x.me, x.friend])).toEqual([
      ["2026-12-10", 50, undefined],
      ["2026-12-12", undefined, 60],
      ["2026-12-14", 55, undefined],
    ]);
  });
  it("shows kilograms in pounds when I use pounds, and keeps lower weights", () => {
    const d = mergeSeries(
      [
        { date: "2026-12-10", weightKg: 45.359 },
        { date: "2026-12-11", weightKg: 40 },
      ],
      [],
      "lb",
    );
    expect(d.map((x) => x.me)).toEqual([100, 88.18]);
  });
  it("two workouts on one day stay two points, and nothing in means nothing out", () => {
    expect(
      mergeSeries(
        [
          { date: "2026-12-10", weightKg: 50 },
          { date: "2026-12-10", weightKg: 52.5 },
        ],
        [],
        "kg",
      ),
    ).toHaveLength(2);
    expect(mergeSeries([], [], "kg")).toEqual([]);
  });
});
