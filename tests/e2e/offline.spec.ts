import { adminClient, exerciseId, expect, loginAs, seedDraftSession, test } from "./fixtures";

test("a weight saved with no signal waits on the phone and is sent, once, when the connection returns", async ({
  page,
  account,
}) => {
  const admin = adminClient();
  const sessionId = await seedDraftSession(account, "E2E offline");
  const exId = await exerciseId("seated-cable-row");
  const rows = async () => {
    const { data } = await admin
      .from("exercise_records")
      .select("weight_kg")
      .eq("session_id", sessionId)
      .eq("exercise_id", exId);
    return (data ?? []).map((r) => Number(r.weight_kg));
  };
  try {
    await loginAs(page, account);
    await page.goto(`/workout/session/${sessionId}/seated-cable-row`);
    await page.waitForLoadState("networkidle");
    await page.context().setOffline(true);
    await page.getByLabel(/today.s highest weight/i).fill("62.5");
    await page.getByRole("button", { name: /save weight/i }).click();
    await expect(page.getByText(/offline draft/i).first()).toBeVisible();
    expect(await rows()).toEqual([]); // not on the server yet
    await page.context().setOffline(false);
    await expect.poll(rows, { timeout: 60_000 }).toEqual([62.5]); // exactly one record
    await expect(page.getByText(/offline draft/i)).toHaveCount(0, { timeout: 30_000 });
  } finally {
    await admin.from("workout_sessions").delete().eq("id", sessionId); // keep the account free of open drafts
  }
});
