import { adminClient, createAccount, deleteAccount, expect, loginAs, test } from "./fixtures";

test("find a person, send a request, they accept; no email address is ever shown", async ({
  page,
  account,
  browser,
}) => {
  const other = await createAccount("friend");
  const baseURL = test.info().project.use.baseURL;
  const ctxB = await browser.newContext({ baseURL });
  try {
    await loginAs(page, account);
    await page.goto(`/friends?q=${other.username}`);
    await expect(page.getByText(other.name).first()).toBeVisible();
    expect(await page.content()).not.toContain(other.email);
    await page.getByRole("button", { name: /^add$/i }).first().click();
    await expect(page.getByText(/friend request sent/i).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /waiting for an answer/i })).toBeVisible();

    // the other person answers
    const b = await ctxB.newPage();
    await loginAs(b, other);
    await b.goto("/friends");
    await expect(b.getByText(account.name).first()).toBeVisible();
    expect(await b.content()).not.toContain(account.email);
    await b
      .getByRole("button", { name: /^accept$/i })
      .first()
      .click();
    await expect
      .poll(async () => {
        const { data } = await adminClient()
          .from("friendships")
          .select("status")
          .or(`requester_id.eq.${account.id},addressee_id.eq.${account.id}`);
        return (data ?? []).map((r) => r.status);
      })
      .toContain("accepted");
  } finally {
    await ctxB.close();
    await deleteAccount(other);
  }
});
