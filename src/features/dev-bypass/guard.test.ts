import { describe, expect, it } from "vitest";
import { devBypassStatus, isDevBypassAllowed, isLocalHost } from "./guard";

const ok = { NODE_ENV: "development", DEV_BYPASS_LOGIN: "true", SUPABASE_SERVICE_ROLE_KEY: "k" };

describe("isDevBypassAllowed", () => {
  it("is on only for development + explicit flag + service key", () => {
    expect(isDevBypassAllowed(ok)).toBe(true);
  });
  it("is off in production, even with the flag", () => {
    expect(isDevBypassAllowed({ ...ok, NODE_ENV: "production" })).toBe(false);
    expect(isDevBypassAllowed({ ...ok, NODE_ENV: "test" })).toBe(false);
  });
  it("is off without the explicit flag", () => {
    expect(isDevBypassAllowed({ ...ok, DEV_BYPASS_LOGIN: undefined })).toBe(false);
    expect(isDevBypassAllowed({ ...ok, DEV_BYPASS_LOGIN: "false" })).toBe(false);
    expect(isDevBypassAllowed({ ...ok, DEV_BYPASS_LOGIN: "1" })).toBe(false);
  });
  it("is off on Vercel", () => {
    expect(isDevBypassAllowed({ ...ok, VERCEL: "1" })).toBe(false);
    expect(isDevBypassAllowed({ ...ok, VERCEL_ENV: "preview" })).toBe(false);
  });
  it("is off without a service key", () => {
    expect(isDevBypassAllowed({ ...ok, SUPABASE_SERVICE_ROLE_KEY: "" })).toBe(false);
  });
});

describe("isLocalHost", () => {
  it("accepts only this computer", () => {
    expect(isLocalHost("localhost:3000")).toBe(true);
    expect(isLocalHost("127.0.0.1:3000")).toBe(true);
  });
  it("rejects everything else, including look-alikes", () => {
    expect(isLocalHost("wreptrack.com")).toBe(false);
    expect(isLocalHost("localhost.evil.com")).toBe(false);
    expect(isLocalHost("192.168.1.5:3000")).toBe(false);
    expect(isLocalHost(null)).toBe(false);
  });
});

describe("devBypassStatus", () => {
  it("shows a setup hint (not the buttons) when the key is missing", () => {
    expect(devBypassStatus({ NODE_ENV: "development", DEV_BYPASS_LOGIN: "true" })).toBe("needs-key");
  });
  it("is on with the key, off in production or on Vercel or without the flag", () => {
    expect(devBypassStatus(ok)).toBe("on");
    expect(devBypassStatus({ ...ok, NODE_ENV: "production" })).toBe("off");
    expect(devBypassStatus({ ...ok, VERCEL: "1" })).toBe("off");
    expect(devBypassStatus({ NODE_ENV: "development", SUPABASE_SERVICE_ROLE_KEY: "k" })).toBe("off");
  });
});
