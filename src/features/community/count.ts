/** Turns whatever the database returned into a safe member count, or null. Never invents a number. */
export function parseCount(value: unknown): number | null {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0) return null;
  return n;
}
