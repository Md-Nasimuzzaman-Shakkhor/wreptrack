// Works out which kind of browser is open, so the install card can give the RIGHT steps.
// Pure function (no window access) so it is easy to test with real user-agent strings.

export type BrowserKind =
  | "ios-safari" // Safari on iPhone/iPad: Share → Add to Home Screen
  | "ios-other" // Chrome / Firefox / Edge on iPhone/iPad: also has Add to Home Screen from iOS 16.4
  | "in-app" // a browser built into another app (WhatsApp, Instagram, Messenger…): cannot install at all
  | "other"; // desktop, Android Chrome etc.: the browser's own install offer is used

const IN_APP =
  /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|WhatsApp|Snapchat|TikTok|BytedanceWebview|Twitter|LinkedInApp|Pinterest|GSA\/|; wv\)/i;

export function detectBrowser(ua: string, platform = "", touchPoints = 0): BrowserKind {
  const iPadOs = platform === "MacIntel" && touchPoints > 1; // iPadOS pretends to be a Mac
  const ios = /iPhone|iPad|iPod/.test(ua) || iPadOs;
  if (IN_APP.test(ua)) return "in-app";
  if (!ios) return "other";
  if (/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/.test(ua)) return "ios-other";
  // a WebView inside an app has no "Safari/" token; real Safari always does
  if (!/Safari\//.test(ua) && /Mobile\//.test(ua)) return "in-app";
  return "ios-safari";
}
