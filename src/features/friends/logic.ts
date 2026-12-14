// Pure logic for the Friends section: ranking, wording and safe redirects. Nothing here touches the database.
import { addDays, consistencyPercent } from "@/features/home/dates";
import {
  formatDay,
  formatNumber,
  fromKg,
  lowerIsBetter,
  type Convention,
  type Unit,
} from "@/features/sessions/weight";

export type Relation = "none" | "friends" | "sent" | "received" | "self";
export type Visibility = "private" | "friends" | "public";

export type LeaderboardRow = {
  userId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  isMe: boolean;
  /** completed workouts in the week */
  completed: number;
  /** that person's own weekly target */
  target: number;
};
export type RankedRow = LeaderboardRow & { percent: number; rank: number };

/**
 * Weekly consistency ranking: min(completed / target, 1) × 100. A person with a target of 3 who did 3 ties a person
 * with a target of 5 who did 5. Weight never enters the ranking. Ties share a rank (1, 1, 3), and inside a tie the
 * person with more workouts is listed first, then by name, so the order is stable.
 */
export function rankLeaderboard(rows: readonly LeaderboardRow[]): RankedRow[] {
  const withPct = rows.map((r) => ({ ...r, percent: consistencyPercent(r.completed, r.target) }));
  withPct.sort(
    (a, b) =>
      b.percent - a.percent ||
      b.completed - a.completed ||
      a.displayName.localeCompare(b.displayName) ||
      a.username.localeCompare(b.username),
  );
  return withPct.map((r) => ({ ...r, rank: 1 + withPct.filter((o) => o.percent > r.percent).length }));
}

/** "Today", "Yesterday" or "14 Dec". A date from the future (a phone ahead of the server clock) still reads "Today". */
export function relativeDay(date: string, today: string): string {
  if (date >= today) return "Today";
  if (date === addDays(today, -1)) return "Yesterday";
  return formatDay(date);
}

export type BestComparison = {
  /** ▲ I am ahead, ▼ they are ahead, = level. Shown with words as well, never colour alone. */
  symbol: "▲" | "▼" | "=";
  amount: string;
  text: string;
  /** true = I am ahead, false = they are ahead, null = level */
  ahead: boolean | null;
};

/** My best against theirs, worked out in kilograms and shown in my unit. For assisted exercises LESS assistance is ahead. */
export function compareBest(opts: {
  mineKg: number;
  theirKg: number;
  unit: Unit;
  convention: Convention;
}): BestComparison {
  const { mineKg, theirKg, unit, convention } = opts;
  const diff = fromKg(mineKg - theirKg, unit);
  if (Math.abs(diff) < 0.005) return { symbol: "=", amount: "Level", text: "Same best weight", ahead: null };
  const amount = `${formatNumber(Math.abs(diff))} ${unit}`;
  const iLift = diff > 0; // I have the bigger number
  if (lowerIsBetter(convention)) {
    return iLift
      ? { symbol: "▼", amount, text: `They use ${amount} less assistance`, ahead: false }
      : { symbol: "▲", amount, text: `You use ${amount} less assistance`, ahead: true };
  }
  return iLift
    ? { symbol: "▲", amount, text: `You lift ${amount} more`, ahead: true }
    : { symbol: "▼", amount, text: `They lift ${amount} more`, ahead: false };
}

export const VISIBILITY_WORD: Record<Visibility, string> = {
  private: "Only me",
  friends: "My friends",
  public: "Everyone on WRepTrack",
};

const RETURN_PATH = /^\/(friends|profile\/privacy)(\/[A-Za-z0-9-]{1,64}){0,2}(\?[A-Za-z0-9_=&%.-]{0,160})?$/;

/** Where an action may send the person back to. Anything that is not one of our own Friends or privacy pages is ignored. */
export function safeReturnPath(raw: unknown, fallback = "/friends"): string {
  if (typeof raw !== "string" || raw.length > 220) return fallback;
  return RETURN_PATH.test(raw) ? raw : fallback;
}

/** Adds ?notice=… or ?error=… to a path, replacing any earlier one. */
export function withResult(path: string, key: "notice" | "error", value: string): string {
  const u = new URL(path, "http://local");
  u.searchParams.delete("notice");
  u.searchParams.delete("error");
  u.searchParams.set(key, value);
  return u.pathname + u.search;
}

export type CompareDatum = { t: number; date: string; me?: number; friend?: number };

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Two people's real saved weights on one time axis, both worked out in kilograms and shown in MY unit.
 * One point per finished workout for each person; nothing is smoothed or invented, and lower weights stay.
 */
export function mergeSeries(
  mine: readonly { date: string; weightKg: number }[],
  theirs: readonly { date: string; weightKg: number }[],
  unit: Unit,
): CompareDatum[] {
  const row = (date: string, kg: number, who: "me" | "friend"): CompareDatum => ({
    t: Date.parse(`${date}T00:00:00Z`),
    date,
    [who]: round2(fromKg(kg, unit)),
  });
  return [
    ...mine.map((p) => row(p.date, p.weightKg, "me")),
    ...theirs.map((p) => row(p.date, p.weightKg, "friend")),
  ]
    .filter((d) => Number.isFinite(d.t))
    .sort((a, b) => a.t - b.t);
}
