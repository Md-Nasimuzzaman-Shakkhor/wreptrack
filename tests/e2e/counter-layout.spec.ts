import { expect, loginAs, memberCountAs, test } from "./fixtures";

const PAGES = ["/home", "/workout", "/progress", "/friends", "/profile", "/exercises/lat-pulldown"];
const WIDTHS = [360, 375, 390, 430, 768, 1440];
const counter = (page: import("@playwright/test").Page) =>
  page.locator("header [title$='verified WRepTrack members']");

test("the member counter is the same real number on every main page", async ({ page, account }) => {
  await loginAs(page, account);
  const real = await memberCountAs(account);
  const seen = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    await expect(counter(page).first()).toBeVisible();
    seen.add((await counter(page).first().innerText()).replace(/\D/g, ""));
  }
  expect(seen.size).toBe(1);
  expect([...seen][0]).toBe(String(real)); // never a made-up number; test accounts are not counted
});

test.describe("layout at every phone and desktop width", () => {
  for (const width of WIDTHS) {
    test(`${width}px: no sideways scroll, counter beside (not on top of) the logo`, async ({
      page,
      account,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await loginAs(page, account);
      for (const path of [...PAGES, "/gyms", "/profile/privacy"]) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const o = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
        }));
        expect(o.sw, `${path} scrolls sideways`).toBeLessThanOrEqual(o.cw);
      }
      await page.goto("/home");
      const boxes = await page.evaluate(() => {
        const h = document.querySelector("header")!;
        const get = (s: string) => h.querySelector(s)?.getBoundingClientRect();
        const logo = get("a[aria-label='WRepTrack home']");
        const count = get("[title$='verified WRepTrack members']");
        return {
          logoRight: logo?.right ?? 0,
          countLeft: count?.left ?? 0,
          countRight: count?.right ?? 0,
          vw: window.innerWidth,
        };
      });
      expect(boxes.countRight).toBeLessThanOrEqual(boxes.vw);
      if (width < 1024) expect(boxes.countLeft).toBeGreaterThan(boxes.logoRight + 4);
    });
  }
});
