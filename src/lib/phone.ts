/** Phone helpers. Numbers are normalised to E.164 (+8801712345678) before they go anywhere near Supabase. */

export type Country = { code: string; dial: string; name: string };

export const DEFAULT_COUNTRY = "BD";

export const COUNTRIES: readonly Country[] = [
  { code: "BD", dial: "880", name: "Bangladesh" },
  { code: "IN", dial: "91", name: "India" },
  { code: "PK", dial: "92", name: "Pakistan" },
  { code: "NP", dial: "977", name: "Nepal" },
  { code: "LK", dial: "94", name: "Sri Lanka" },
  { code: "AE", dial: "971", name: "United Arab Emirates" },
  { code: "SA", dial: "966", name: "Saudi Arabia" },
  { code: "MY", dial: "60", name: "Malaysia" },
  { code: "SG", dial: "65", name: "Singapore" },
  { code: "GB", dial: "44", name: "United Kingdom" },
  { code: "US", dial: "1", name: "United States / Canada" },
  { code: "AU", dial: "61", name: "Australia" },
] as const;

export function findCountry(code: string): Country | undefined {
  return COUNTRIES.find((c) => c.code === code);
}

const E164 = /^\+[1-9]\d{7,14}$/;

/** Returns an E.164 number, or null when the input cannot be a valid phone number. */
export function normalizePhone(countryCode: string, national: string): string | null {
  const country = findCountry(countryCode);
  if (!country) return null;
  let digits = national.replace(/[\s\-().]/g, "");
  if (!/^\d+$/.test(digits)) return null;
  // Users often type the trunk "0" (01712…) or the country code itself (880 1712…).
  if (digits.startsWith(country.dial) && digits.length > country.dial.length + 7)
    digits = digits.slice(country.dial.length);
  digits = digits.replace(/^0+/, "");
  const e164 = `+${country.dial}${digits}`;
  if (!E164.test(e164)) return null;
  // Bangladesh mobile numbers: +880 1[3-9]XXXXXXXX (10 digits after the country code).
  if (country.code === "BD" && !/^\+8801[3-9]\d{8}$/.test(e164)) return null;
  return e164;
}

/** Masks a number for display: +880 17•• ••• 678. The full number is never shown to other users. */
export function maskPhone(e164: string): string {
  if (e164.length < 8) return "••••";
  return `${e164.slice(0, 6)}${"•".repeat(Math.max(e164.length - 9, 2))}${e164.slice(-3)}`;
}
