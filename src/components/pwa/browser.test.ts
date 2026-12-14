import { describe, expect, it } from "vitest";
import { detectBrowser } from "./browser";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/123.0.6312.52 Mobile/15E148 Safari/604.1";
const IPHONE_FIREFOX =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/124.0 Mobile/15E148 Safari/605.1.15";
const IPHONE_WEBVIEW =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const IPHONE_INSTAGRAM =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 320.0.0.12.108";
const IPHONE_MESSENGER =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0.0.0.0]";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";
const ANDROID_FB =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/450.0.0.0.0;]";
const ANDROID_WHATSAPP_WEBVIEW =
  "Mozilla/5.0 (Linux; Android 13; SM-S918B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/122.0.0.0 Mobile Safari/537.36";
const DESKTOP =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0";
const IPAD_AS_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15";

describe("which browser is this?", () => {
  it("recognises Safari on iPhone", () => expect(detectBrowser(IPHONE_SAFARI, "iPhone")).toBe("ios-safari"));
  it("recognises Chrome and Firefox on iPhone", () => {
    expect(detectBrowser(IPHONE_CHROME, "iPhone")).toBe("ios-other");
    expect(detectBrowser(IPHONE_FIREFOX, "iPhone")).toBe("ios-other");
  });
  it("recognises browsers built into other apps (the usual reason install fails)", () => {
    expect(detectBrowser(IPHONE_WEBVIEW, "iPhone")).toBe("in-app");
    expect(detectBrowser(IPHONE_INSTAGRAM, "iPhone")).toBe("in-app");
    expect(detectBrowser(IPHONE_MESSENGER, "iPhone")).toBe("in-app");
    expect(detectBrowser(ANDROID_FB, "Linux armv8l")).toBe("in-app");
    expect(detectBrowser(ANDROID_WHATSAPP_WEBVIEW, "Linux armv8l")).toBe("in-app");
  });
  it("leaves Android Chrome and desktop to the browser's own install offer", () => {
    expect(detectBrowser(ANDROID_CHROME, "Linux armv8l")).toBe("other");
    expect(detectBrowser(DESKTOP, "Win32")).toBe("other");
  });
  it("treats an iPad that looks like a Mac as iOS, but a real Mac as other", () => {
    expect(detectBrowser(IPAD_AS_MAC, "MacIntel", 5)).toBe("ios-safari");
    expect(detectBrowser(IPAD_AS_MAC, "MacIntel", 0)).toBe("other");
  });
});
