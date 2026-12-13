/** Email helpers. Addresses are trimmed and lower-cased before they go anywhere near Supabase. */

/** Masks an address for display on screen: rahim.khan@gmail.com → ra•••@gmail.com. Never shown to other users. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return "••••";
  const local = email.slice(0, at);
  const domain = email.slice(at);
  return `${local.slice(0, Math.min(2, local.length))}•••${domain}`;
}
