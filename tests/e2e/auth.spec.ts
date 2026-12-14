import { expect, test } from "./fixtures";

const PROTECTED = ["/home", "/workout", "/exercises", "/progress", "/friends", "/profile", "/gyms"];

test.describe("signed out", () => {
  for (const path of PROTECTED) {
    test(`${path} sends a visitor to the login page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    });
  }

  test("a wrong password gets one plain message and no session", async ({ page, account }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(account.email);
    await page.getByLabel(/password/i).fill("definitely-wrong-1!");
    await page.getByRole("button", { name: /^log in$/i }).click();
    await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
    await page.goto("/home");
    await expect(page).toHaveURL(/\/login/);
  });
});

test("log in, see Home, log out, and Home needs a new login", async ({ page, account }) => {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(account.email);
  await page.getByLabel(/password/i).fill(account.password);
  await page.getByRole("button", { name: /^log in$/i }).click();
  await page.waitForURL("**/home");
  const cookies = (await page.context().cookies()).filter((c) => c.name.startsWith("sb-"));
  expect(cookies.length).toBeGreaterThan(0);
  expect(cookies.every((c) => c.httpOnly)).toBe(true);
  await page.goto("/profile");
  await page.getByRole("button", { name: /log out/i }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login/);
});
