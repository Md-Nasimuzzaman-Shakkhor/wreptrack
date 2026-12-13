import { expect, test } from "@playwright/test";

const WIDTHS = [360, 375, 390, 430, 768, 1440];
const ROUTES = ["/", "/login", "/register", "/home", "/workout", "/progress", "/friends", "/profile"];

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const route of ROUTES) {
      test(`${route} has no horizontal overflow`, async ({ page }) => {
        await page.goto(route);
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
      });
    }

    test("app header items do not overlap", async ({ page }) => {
      await page.goto("/home");
      const boxes = await page.evaluate(() => {
        const header = document.querySelector("header")!;
        const sel = [
          "a[aria-label='WRepTrack home']",
          "[role='status']",
          "button[aria-label='Notifications']",
          "a[aria-label='Your profile']",
        ];
        return sel
          .map((s) => header.querySelector(s)?.getBoundingClientRect())
          .filter(Boolean)
          .map((r) => ({ l: r!.left, r: r!.right }))
          .filter((b) => b.r > 0);
      });
      for (let i = 1; i < boxes.length; i++) expect(boxes[i].l).toBeGreaterThanOrEqual(boxes[i - 1].r - 0.5);
    });
  });
}
