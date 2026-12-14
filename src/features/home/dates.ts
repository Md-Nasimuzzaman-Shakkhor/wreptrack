// Pure date helpers for the Home calendar and weekly consistency.
// Everything works on plain "YYYY-MM-DD" strings (a workout's date is the phone's local date), so the server and
// the browser always agree and no time zone can shift a day. Weeks run Monday → Sunday.

const pad = (n: number) => String(n).padStart(2, "0");
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseIso(iso: string): { y: number; m: number; d: number } | null {
  const m = ISO.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const t = new Date(Date.UTC(y, mo - 1, d));
  // reject 2026-02-31 and friends
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
  return { y, m: mo, d };
}

export function toIso(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** The browser's own calendar date ("today" for the person holding the phone). */
export function localIsoDate(now: Date = new Date()): string {
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** The server's idea of today (UTC). Only used for the first paint; the browser then switches to its local date. */
export function utcIsoDate(now: Date = new Date()): string {
  return toIso(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
}

export function addDays(iso: string, n: number): string {
  const p = parseIso(iso);
  if (!p) return iso;
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d + n));
  return toIso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** Monday of the week that contains `iso`. */
export function weekStart(iso: string): string {
  const p = parseIso(iso);
  if (!p) return iso;
  const dow = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); // 0 = Sunday
  return addDays(iso, -((dow + 6) % 7));
}

/** "2026-12" */
export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function addMonths(key: string, n: number): string {
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  if (!m) return key;
  const total = Number(m[1]) * 12 + (Number(m[2]) - 1) + n;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-12" → "December 2026" */
export function monthLabel(key: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  if (!m) return key;
  return `${MONTH_NAMES[Number(m[2]) - 1] ?? ""} ${m[1]}`.trim();
}

/** "2026-12-13" → "13 December 2026" (spoken labels) */
export function longDay(iso: string): string {
  const p = parseIso(iso);
  if (!p) return iso;
  return `${p.d} ${MONTH_NAMES[p.m - 1]} ${p.y}`;
}

export type DayCell = { date: string; day: number; inMonth: boolean };

/** Whole weeks (Monday first) that cover the month, including the greyed days around it. 4–6 rows of 7. */
export function monthGrid(key: string): DayCell[][] {
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  if (!m) return [];
  const first = toIso(Number(m[1]), Number(m[2]), 1);
  const start = weekStart(first);
  const weeks: DayCell[][] = [];
  let cursor = start;
  for (let w = 0; w < 6; w++) {
    const row: DayCell[] = [];
    for (let i = 0; i < 7; i++) {
      row.push({ date: cursor, day: Number(cursor.slice(8, 10)), inMonth: monthKey(cursor) === key });
      cursor = addDays(cursor, 1);
    }
    // stop once a whole row lies after the month
    if (w > 0 && !row.some((c) => c.inMonth)) break;
    weeks.push(row);
  }
  return weeks;
}

/** Consistency = min(completed workouts this week / weekly target, 1) × 100, as a whole number. */
export function consistencyPercent(done: number, target: number): number {
  if (!Number.isFinite(done) || !Number.isFinite(target) || target < 1) return 0;
  return Math.round(Math.min(Math.max(done, 0) / target, 1) * 100);
}

/** Completed workouts (one entry per workout) that fall in the Monday–Sunday week containing `today`. */
export function countInWeek(dates: readonly string[], today: string): number {
  const start = weekStart(today);
  const end = addDays(start, 6);
  return dates.filter((d) => d >= start && d <= end).length;
}

export function countInMonth(dates: readonly string[], key: string): number {
  return dates.filter((d) => monthKey(d) === key).length;
}
