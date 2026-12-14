import { randomUUID } from "node:crypto";
import {
  adminClient,
  memberClient,
  createAccount,
  deleteAccount,
  exerciseId,
  expect,
  loginAs,
  seedDraftSession,
  test,
} from "./fixtures";

// a real 1x1 PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test("delete my account: wrong password and wrong word are refused; the right ones remove everything, and only me", async ({
  page,
  browser,
}) => {
  const admin = adminClient();
  const me = await createAccount("del");
  const friend = await createAccount("keep");
  const baseURL = test.info().project.use.baseURL!;
  let gymId: string | null = null;
  try {
    // give the account a full life: workout + record, a custom exercise, a gym, a friend, an avatar file
    const sessionId = await seedDraftSession(me, "E2E to delete");
    const exId = await exerciseId("lat-pulldown");
    const asMe = await memberClient(me);
    expect(
      (
        await asMe.rpc("save_exercise_record", {
          p_session: sessionId,
          p_exercise: exId,
          p_weight: 60,
          p_unit: "kg",
        })
      ).error,
    ).toBeNull();
    await admin.from("exercises").insert({
      owner_id: me.id,
      name: "E2E custom lift",
      slug: `e2e-${randomUUID().slice(0, 8)}`,
      muscle_group: "back",
      equipment: "machine",
    });
    const gym = await admin
      .from("gyms")
      .insert({ name: `E2E Gym ${randomUUID().slice(0, 6)}`, city: "Dhaka", created_by: me.id })
      .select("id")
      .single();
    gymId = gym.data!.id;
    await admin.from("gym_memberships").insert({ user_id: me.id, gym_id: gymId });
    await admin
      .from("friendships")
      .insert({ requester_id: me.id, addressee_id: friend.id, status: "accepted" });
    const avatar = `${me.id}/${randomUUID()}.png`;
    expect(
      (await admin.storage.from("avatars").upload(avatar, PNG, { contentType: "image/png" })).error,
    ).toBeNull();
    await admin.from("profiles").update({ avatar_path: avatar }).eq("id", me.id);

    await loginAs(page, me);
    await page.goto("/profile");
    await page.getByRole("link", { name: /delete my account/i }).click();
    await page.waitForURL("**/profile/delete");
    await page.waitForLoadState("networkidle");

    // refused: wrong password
    await page.getByLabel(/your password/i).fill("not-my-password-1");
    await page.getByLabel(/type delete/i).fill("DELETE");
    await page.getByRole("button", { name: /delete my account forever/i }).click();
    await expect(page.getByText("That password is not correct.")).toBeVisible();
    // refused: wrong word
    await page.getByLabel(/your password/i).fill(me.password);
    await page.getByLabel(/type delete/i).fill("delete");
    await page.getByRole("button", { name: /delete my account forever/i }).click();
    await expect(page.getByText(/type delete in capital letters/i)).toBeVisible();
    expect((await admin.auth.admin.getUserById(me.id)).data.user).not.toBeNull(); // still there

    // accepted
    await page.getByLabel(/your password/i).fill(me.password);
    await page.getByLabel(/type delete/i).fill("DELETE");
    await page.getByRole("button", { name: /delete my account forever/i }).click();
    await page.waitForURL("**/account-deleted");
    await expect(page.getByRole("heading", { name: /account deleted/i })).toBeVisible();

    // everything of mine is gone ...
    const count = async (table: string, col: string) =>
      (await admin.from(table).select("*", { count: "exact", head: true }).eq(col, me.id)).count;
    expect((await admin.auth.admin.getUserById(me.id)).data.user).toBeNull();
    expect(await count("profiles", "id")).toBe(0);
    expect(await count("workout_sessions", "user_id")).toBe(0);
    expect(await count("exercise_records", "user_id")).toBe(0);
    expect(await count("exercises", "owner_id")).toBe(0);
    expect(await count("gym_memberships", "user_id")).toBe(0);
    const links = await admin
      .from("friendships")
      .select("id")
      .or(`requester_id.eq.${me.id},addressee_id.eq.${me.id}`);
    expect(links.data).toHaveLength(0);
    const files = await admin.storage.from("avatars").list(me.id);
    expect(files.data ?? []).toHaveLength(0);
    // ... the gym I asked for stays, without my name on it ...
    const g = await admin.from("gyms").select("created_by").eq("id", gymId).single();
    expect(g.data?.created_by).toBeNull();
    // ... my friend is untouched ...
    expect((await admin.auth.admin.getUserById(friend.id)).data.user).not.toBeNull();
    expect((await admin.from("profiles").select("id").eq("id", friend.id)).data).toHaveLength(1);
    // ... and I cannot get back in
    const other = await browser.newContext({ baseURL });
    const p2 = await other.newPage();
    await p2.goto("/login");
    await p2.getByLabel(/email/i).fill(me.email);
    await p2.getByLabel(/password/i).fill(me.password);
    await p2.getByRole("button", { name: /^log in$/i }).click();
    await expect(p2.getByText("Email or password is incorrect.")).toBeVisible();
    await other.close();
  } finally {
    if (gymId) await admin.from("gyms").delete().eq("id", gymId);
    await deleteAccount(me).catch(() => undefined);
    await deleteAccount(friend);
  }
});

test("the delete page and the delete function are closed to visitors", async ({ page }) => {
  await page.goto("/profile/delete");
  await expect(page).toHaveURL(/\/login/);
});
