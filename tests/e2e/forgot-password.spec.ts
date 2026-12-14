import { adminClient, createAccount, deleteAccount, expect, loginAs, test } from "./fixtures";

/** An emailed code, made by the admin API so no real email is needed (the app's own mail step is not what is tested here). */
async function freshCode(email: string): Promise<string> {
  const { data, error } = await adminClient().auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.email_otp) throw new Error("no code: " + error?.message);
  return data.properties.email_otp;
}

test("forgot password: code, new password, old password dead, other devices signed out", async ({
  page,
  browser,
}) => {
  const a = await createAccount("reset");
  const baseURL = test.info().project.use.baseURL!;
  const other = await browser.newContext({ baseURL }); // "another phone" that is signed in with the OLD password
  try {
    const phone = await other.newPage();
    await loginAs(phone, a);

    // an address nobody uses gets the same screen (no account guessing) and no email is sent
    await page.goto("/login");
    await page.getByRole("link", { name: /forgot password/i }).click();
    await page.waitForLoadState("networkidle"); // let the page finish starting up before typing
    await page.getByRole("textbox", { name: /^email$/i }).fill(`nobody-${Date.now()}@wreptrack.test`);
    await page.getByRole("button", { name: /send code/i }).click();
    await expect(page).toHaveURL(/forgot-password\/code/);
    await expect(page.getByText(/if an account exists/i)).toBeVisible();

    // the real owner: continue with a known code (cookie is what step 1 would have set)
    await page.context().addCookies([
      {
        name: "wrt_reset",
        value: encodeURIComponent(JSON.stringify({ email: a.email })),
        url: baseURL,
        httpOnly: true,
      },
    ]);
    await page.goto("/forgot-password/code");
    await page.getByLabel(/verification code/i).fill("000000");
    await page.getByRole("button", { name: /^verify$/i }).click();
    await expect(page.getByText(/wrong or has expired/i)).toBeVisible();

    await page.getByLabel(/verification code/i).fill(await freshCode(a.email));
    await page.getByRole("button", { name: /^verify$/i }).click();
    await page.waitForURL("**/reset-password");

    const newPassword = a.password + "-new";
    await page.getByLabel(/^new password$/i).fill("short");
    await page.getByLabel(/confirm new password/i).fill("short");
    await page.getByRole("button", { name: /save new password/i }).click();
    await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
    await page.getByLabel(/^new password$/i).fill(newPassword);
    await page.getByLabel(/confirm new password/i).fill(newPassword);
    await page.getByRole("button", { name: /save new password/i }).click();
    await page.waitForURL("**/home");

    // the other phone is signed out; the old password no longer works; the new one does
    await phone.goto("/home");
    await expect(phone).toHaveURL(/\/login/);
    const fresh = await browser.newContext({ baseURL });
    const p3 = await fresh.newPage();
    await p3.goto("/login");
    await p3.getByLabel(/email/i).fill(a.email);
    await p3.getByLabel(/password/i).fill(a.password);
    await p3.getByRole("button", { name: /^log in$/i }).click();
    await expect(p3.getByText("Email or password is incorrect.")).toBeVisible();
    await p3.getByLabel(/password/i).fill(newPassword);
    await p3.getByRole("button", { name: /^log in$/i }).click();
    await p3.waitForURL("**/home");
    await fresh.close();
  } finally {
    await other.close();
    await deleteAccount(a);
  }
});

test("the new-password step refuses a normal password session and a visitor with no session", async ({
  page,
  account,
}) => {
  await page.goto("/reset-password");
  await expect(page).toHaveURL(/forgot-password/);
  await loginAs(page, account); // signed in with a password, not with an emailed code
  await page.goto("/reset-password");
  await page.getByLabel(/^new password$/i).fill("Another-Pass-123");
  await page.getByLabel(/confirm new password/i).fill("Another-Pass-123");
  await page.getByRole("button", { name: /save new password/i }).click();
  await expect(page.getByText(/fresh email code/i)).toBeVisible();
  // and the password really did not change
  await page.context().clearCookies();
  await loginAs(page, account);
});
