import { defineConfig } from "@playwright/test";

/**
 * End-to-end tests run a real browser against a running copy of the app (default: the dev server on :3000, or
 * point E2E_BASE_URL at a production build). They need `.env.local` with the service key: every test file makes
 * its own throwaway, test-flagged account (never counted as a member) and deletes it afterwards.
 * NOTE: they talk to the Supabase project named in `.env.local`, which is currently the only (live) project.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1, // one shared database: keep runs predictable
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: { baseURL, channel: process.env.E2E_CHANNEL ?? "msedge", trace: "retain-on-failure" },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
