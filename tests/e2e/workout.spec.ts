import { adminClient, exerciseId, expect, loginAs, seedDraftSession, test } from "./fixtures";

test("core loop: save a weight, the best is kept, and it only counts once the workout is finished", async ({
  page,
  account,
}) => {
  const admin = adminClient();
  const sessionId = await seedDraftSession(account, "E2E Pull");
  const exId = await exerciseId("lat-pulldown");
  const stored = async () => {
    const { data } = await admin
      .from("exercise_records")
      .select("weight_kg")
      .eq("session_id", sessionId)
      .eq("exercise_id", exId);
    return (data ?? []).map((r) => Number(r.weight_kg));
  };
  await loginAs(page, account);

  // nothing is counted yet
  await page.goto("/exercises/lat-pulldown");
  await expect(page.getByText(/Nothing saved yet/)).toBeVisible();

  // a value that is not a weight is refused and nothing is stored
  await page.goto(`/workout/session/${sessionId}/lat-pulldown`);
  const box = page.getByLabel(/today.s highest weight/i);
  await box.fill("abc");
  await page.getByRole("button", { name: /save weight/i }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  expect(await stored()).toEqual([]);

  // a real weight is saved
  await box.fill("55");
  await page.getByRole("button", { name: /save weight/i }).click();
  await expect(page.getByRole("button", { name: /save again/i })).toBeVisible();
  expect(await stored()).toEqual([55]);

  // saving a lower number later keeps the best one (and never makes a second record)
  await box.fill("50");
  await page.getByRole("button", { name: /save again/i }).click();
  await expect.poll(stored).toEqual([55]);
  await expect(box).toHaveValue("55");

  // while the workout is only a draft it does not count anywhere
  await page.goto("/exercises/lat-pulldown");
  await expect(page.getByText(/Nothing saved yet/)).toBeVisible();

  // finish it: now it counts
  await page.goto(`/workout/session/${sessionId}`);
  await page.getByRole("button", { name: /complete workout/i }).click();
  await expect(page.getByText(/completed workout/i).first()).toBeVisible();
  await page.goto("/exercises/lat-pulldown");
  await expect(page.getByText(/Nothing saved yet/)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /your progress/i })).toBeVisible();
  await expect(page.getByText("55").first()).toBeVisible();
});
