// Pure weight helpers for workout logging. No I/O, so they are easy to test.
// Weights are stored as entered (weight + unit) and compared through a canonical kilogram value.

export type Unit = "kg" | "lb";
export type Convention = "total_with_bar" | "per_dumbbell" | "machine_stack" | "added_load" | "assistance";

const KG_PER_LB = 0.45359237;
export const MAX_WEIGHT = 2000;

/** Parses what a person types ("55", "47,5", " 12.25 "). Returns null for anything unusable. */
export function parseWeight(input: string): number | null {
  const s = input.trim().replace(",", ".");
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n <= MAX_WEIGHT ? n : null;
}

/** Same rounding as the database's generated weight_kg column (3 decimals). */
export function toKg(weight: number, unit: Unit): number {
  return unit === "lb" ? Math.round(weight * KG_PER_LB * 1000) / 1000 : weight;
}

export function fromKg(kg: number, unit: Unit): number {
  return unit === "lb" ? kg / KG_PER_LB : kg;
}

/** "55", "47.5", "12.25": no trailing zeros. */
export function formatNumber(n: number, maxDecimals = 2): string {
  const f = 10 ** maxDecimals;
  return String(Math.round(n * f) / f);
}

export function formatWeight(weight: number, unit: Unit): string {
  return `${formatNumber(weight)} ${unit}`;
}

/** For assisted exercises a LOWER number is better; for everything else higher is better. */
export function lowerIsBetter(convention: Convention): boolean {
  return convention === "assistance";
}

export type Change = {
  symbol: "▲" | "▼" | "=";
  /** e.g. "+5 kg", "−2.5 kg", "No change" */
  amount: string;
  /** Plain words for screen readers and the visible label. */
  text: string;
  /** true = better than last time, false = worse, null = same. Never shown with colour, only words and symbols. */
  better: boolean | null;
};

/**
 * Difference against the previous session, computed in kilograms (so kg and lb sessions compare fairly)
 * and shown in `unit`. Anything under 0.005 of the display unit counts as no change.
 */
export function describeChange(opts: {
  prevKg: number;
  curKg: number;
  unit: Unit;
  convention: Convention;
}): Change {
  const { prevKg, curKg, unit, convention } = opts;
  const diff = fromKg(curKg - prevKg, unit);
  if (Math.abs(diff) < 0.005)
    return { symbol: "=", amount: "No change", text: "Same as last time", better: null };
  const up = diff > 0;
  const amount = `${up ? "+" : "−"}${formatNumber(Math.abs(diff))} ${unit}`;
  if (lowerIsBetter(convention)) {
    return {
      symbol: up ? "▲" : "▼",
      amount,
      text: up ? "More assistance than last time" : "Less assistance than last time (stronger)",
      better: !up,
    };
  }
  return {
    symbol: up ? "▲" : "▼",
    amount,
    text: up ? "Heavier than last time" : "Lighter than last time",
    better: up,
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-10" → "10 Dec". Plain string work, so server and browser always agree. */
export function formatDay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? ""}`.trim();
}
