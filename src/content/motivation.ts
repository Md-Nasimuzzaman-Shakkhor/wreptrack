/**
 * Centralised WRepTrack motivational copy. Every page pulls its line from here so the voice stays consistent.
 * Original wording — keep lines short (≤ 48 characters) so they fit one line on a 360px phone.
 */

export const PAGE_MOTIVATION = {
  landing: "BUILT UNDER PRESSURE.",
  login: "YOUR NEXT MILESTONE STARTS HERE.",
  register: "EVERY STRONG JOURNEY STARTS SOMEWHERE.",
  onboarding: "SET THE FOUNDATION. THEN BUILD ON IT.",
  home: "CONSISTENCY BUILDS STRENGTH.",
  workout: "EVERY LIFT COUNTS. MAKE TODAY COUNT.",
  exercise: "REMEMBER YOUR LAST LIFT. BEAT IT.",
  progress: "SMALL IMPROVEMENTS. EXTRAORDINARY RESULTS.",
  friends: "TRAIN TOGETHER. PUSH EACH OTHER FORWARD.",
  profile: "YOUR JOURNEY. YOUR DISCIPLINE. YOUR SIGNATURE.",
  notifications: "STAY LOCKED IN.",
} as const;

export type MotivationPage = keyof typeof PAGE_MOTIVATION;

/** General lines that may rotate in secondary places (never inside the weight-entry flow). */
export const ROTATING_MOTIVATION = [
  "BUILT UNDER PRESSURE.",
  "STRENGTH IS EARNED, NOT GIVEN.",
  "YOUR ONLY COMPETITION IS YOUR PREVIOUS SELF.",
  "ONE SESSION AT A TIME.",
  "DISCIPLINE MAKES THE DIFFERENCE.",
  "PROGRESS DOES NOT HAPPEN OVERNIGHT.",
  "YOUR JOURNEY. YOUR RULES.",
  "STRONG HABITS BUILD STRONG RESULTS.",
] as const;

export function getPageMotivation(page: MotivationPage): string {
  return PAGE_MOTIVATION[page];
}

/** Deterministic pick (same line for the same seed) so server and client render identical text. */
export function pickRotatingMotivation(seed: number): string {
  const n = ROTATING_MOTIVATION.length;
  const index = ((Math.trunc(seed) % n) + n) % n;
  return ROTATING_MOTIVATION[index];
}

export const BRAND = {
  product: "WRepTrack",
  company: "Signature7 Tech",
  slogan: "BUILT UNDER PRESSURE.",
  tagline: "TRACK EVERY LIFT. OWN EVERY MILESTONE.",
  attribution: "A SIGNATURE7 TECH PRODUCT",
  attributionLong: "WRepTrack — A Signature7 Tech Product.",
} as const;
