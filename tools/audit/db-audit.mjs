// WRepTrack — repeatable database / row-level-security audit (Phase 11).
//
//   npm run audit:db
//
// Runs against the project in .env.local (the service key is read from there and NEVER printed). It creates three
// throwaway, test-flagged users (owner A, outsider B, friend-target C), tries to break every rule as B and as an
// anonymous visitor, and deletes everything it made. Read the PASS/FAIL lines; any FAIL is a real hole.
//
// Structural checks use the Supabase CLI (`supabase db query --remote --read-only`), so run `supabase login` first.

import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes, randomUUID } from "node:crypto";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!URL_ || !ANON || !env.SUPABASE_SERVICE_ROLE_KEY)
  throw new Error("Missing Supabase settings in .env.local");
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL_, env.SUPABASE_SERVICE_ROLE_KEY, opts);
const anon = createClient(URL_, ANON, opts);

let pass = 0;
let fail = 0;
const ok = (cond, msg) => {
  if (cond) pass++;
  else fail++;
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
// a seeding step that must work: throw with the database's own message if it does not
const must = async (label, p) => {
  const r = await p;
  if (r.error || r.data == null)
    throw new Error(`${label} failed: ${r.error?.code ?? "no data"} ${r.error?.message ?? ""}`.slice(0, 200));
  return r.data;
};
// a gap we know about and have written down: reported, but it does not fail the run
let knownOpen = 0;
const known = (cond, msg) => {
  if (cond) pass++;
  else knownOpen++;
  console.log(`${cond ? "PASS" : "KNOWN-OPEN"} ${msg}`);
};
const rand = () => randomBytes(4).toString("hex");
const today = new Date().toISOString().slice(0, 10);

function sql(query) {
  // the query goes through a temporary file, so quoting and spaces can never break the command line
  const file = join(tmpdir(), `wrt-audit-${rand()}.sql`);
  writeFileSync(file, query);
  try {
    const out = execFileSync("npx", ["supabase", "db", "query", "--remote", "--read-only", "--file", file], {
      encoding: "utf8",
      shell: true,
      maxBuffer: 10 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
    return JSON.parse(out.slice(out.indexOf("{"))).rows ?? [];
  } catch (e) {
    throw new Error("SQL check failed: " + String(e.stdout || e.message).slice(0, 200));
  } finally {
    rmSync(file, { force: true });
  }
}

// ───────────────────────────── structure ─────────────────────────────
console.log("\n== Structure (read-only SQL) ==");
{
  const t = sql(`select c.relname t, c.relrowsecurity rls,
    (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=c.relname) pol,
    has_table_privilege('anon', c.oid, 'select,insert,update,delete') anon_any
    from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'`);
  ok(t.length >= 10, `found ${t.length} public tables`);
  ok(
    t.every((r) => r.rls),
    `row-level security is ON for every table (${
      t
        .filter((r) => !r.rls)
        .map((r) => r.t)
        .join(",") || "none missing"
    })`,
  );
  ok(
    t.every((r) => Number(r.pol) > 0),
    `every table has at least one policy (${
      t
        .filter((r) => !Number(r.pol))
        .map((r) => r.t)
        .join(",") || "none missing"
    })`,
  );
  ok(
    t.every((r) => !r.anon_any),
    "the anonymous role has no direct table privileges",
  );

  const nosp = sql(`select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.prosecdef
      and (p.proconfig is null or not exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%'))`);
  ok(
    nosp.length === 0,
    `every SECURITY DEFINER function pins search_path (${nosp.map((r) => r.proname).join(",") || "none missing"})`,
  );

  // trigger functions cannot be called through the API at all, so their EXECUTE grant is not an exposure
  const triggerFns = new Set(
    sql(
      `select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prorettype='pg_catalog.trigger'::regtype`,
    ).map((r) => r.proname),
  );
  const anonFns = sql(`select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.prokind='f' and has_function_privilege('anon', p.oid, 'execute') order by 1`).map(
    (r) => r.proname,
  );
  const ALLOWED_ANON = new Set(["is_username_available", "verified_member_count"]);
  const unexpected = anonFns.filter((f) => !ALLOWED_ANON.has(f) && !triggerFns.has(f));
  ok(
    unexpected.length === 0,
    `anonymous visitors can run only the intended functions (${anonFns.join(", ")}${unexpected.length ? " | UNEXPECTED: " + unexpected.join(",") : ""})`,
  );

  const helpers = sql(`select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname in ('are_friends','can_view','relation_to')
      and has_function_privilege('authenticated', p.oid, 'execute')`);
  ok(
    helpers.length === 0,
    `internal helper functions are not callable by signed-in users (${helpers.map((r) => r.proname).join(",") || "none"})`,
  );

  const col = (tbl, c) =>
    sql(
      `select has_column_privilege('authenticated','public.${tbl}','${c}','update') u, has_column_privilege('authenticated','public.${tbl}','${c}','insert') i`,
    )[0];
  for (const [tbl, c] of [
    ["profiles", "is_test_account"],
    ["profiles", "account_status"],
    ["profiles", "onboarding_completed_at"],
    ["profiles", "wrepcheck_id"],
    ["gyms", "status"],
  ]) {
    const r = col(tbl, c);
    ok(!r.u && !r.i, `admin-only column ${tbl}.${c} cannot be written by users`);
  }
}

// ───────────────────────────── users ─────────────────────────────
console.log("\n== Setup (three throwaway users) ==");
const baseline = (await anon.rpc("verified_member_count")).data;
const made = [];
async function makeUser(tag) {
  const email = `wrt-audit-${tag}-${rand()}@wreptrack.test`;
  const password = `${randomBytes(18).toString("base64url")}aA1`;
  const c = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (c.error) throw new Error("createUser failed: " + c.error.message);
  const id = c.data.user.id;
  made.push(id);
  const u = await admin
    .from("profiles")
    .update({
      username: `audit_${tag}_${rand()}`,
      display_name: `Audit ${tag}`,
      onboarding_completed_at: new Date().toISOString(),
      is_test_account: true,
    })
    .eq("id", id);
  if (u.error) throw new Error("profile update failed: " + u.error.message);
  const client = createClient(URL_, ANON, opts);
  const s = await client.auth.signInWithPassword({ email, password });
  if (s.error) throw new Error("sign-in failed: " + s.error.message);
  return { id, client };
}
const cleanup = { gyms: [], sessions: [] };
let A, B, C;
try {
  [A, B, C] = [await makeUser("a"), await makeUser("b"), await makeUser("c")];
  ok(true, "created users A (owner), B (outsider), C (friend target)");
  const afterCount = (await anon.rpc("verified_member_count")).data;
  ok(
    afterCount === baseline,
    `test-flagged, finished accounts are NOT counted as members (${baseline} → ${afterCount})`,
  );

  // ───────────── seed A's private data through A's own (RLS-checked) client ─────────────
  const { data: shared } = await admin
    .from("exercises")
    .select("id,muscle_group,equipment,tracking_convention,slug")
    .is("owner_id", null)
    .limit(2);
  const split = (
    await A.client.from("workout_splits").insert({ user_id: A.id, name: "Audit split" }).select("id").single()
  ).data;
  const day = (
    await A.client
      .from("workout_days")
      .insert({ user_id: A.id, split_id: split.id, name: "Audit day" })
      .select("id")
      .single()
  ).data;
  const dayEx = (
    await A.client
      .from("workout_day_exercises")
      .insert({ user_id: A.id, day_id: day.id, exercise_id: shared[0].id })
      .select("day_id")
      .single()
  ).data;
  const custom = await A.client
    .from("exercises")
    .insert({
      owner_id: A.id,
      name: "Audit lift " + rand(),
      muscle_group: shared[0].muscle_group,
      equipment: shared[0].equipment,
      tracking_convention: shared[0].tracking_convention,
    })
    .select("id")
    .single();
  const session = await must(
    "start workout",
    A.client
      .from("workout_sessions")
      .insert({ user_id: A.id, title: "Audit session", session_date: today })
      .select("id")
      .single(),
  );
  cleanup.sessions.push(session?.id);
  const saved = await A.client.rpc("save_exercise_record", {
    p_session: session.id,
    p_exercise: shared[0].id,
    p_weight: 77.5,
    p_unit: "kg",
  });
  const record = (
    await admin.from("exercise_records").select("id,weight").eq("session_id", session.id).single()
  ).data;
  const gym = await A.client
    .from("gyms")
    .insert({ name: "Audit Gym " + rand(), city: "Audit City", created_by: A.id })
    .select("id,status")
    .single();
  if (gym.data) cleanup.gyms.push(gym.data.id);
  await A.client
    .from("gym_memberships")
    .insert({ user_id: A.id, gym_id: gym.data?.id })
    .select("user_id")
    .single();
  ok(
    !!split && !!day && !!dayEx && !!session && !!saved.data && !!record && !custom.error,
    "A can create their own routine, workout, custom exercise and record",
  );
  ok(gym.data?.status === "pending", `A's new gym starts as "pending" (${gym.data?.status})`);

  // ───────────── B (outsider) tries to read A's data ─────────────
  console.log("\n== Outsider B cannot read A's data ==");
  const reads = [
    ["profiles", "id", A.id],
    ["workout_splits", "user_id", A.id],
    ["workout_days", "user_id", A.id],
    ["workout_day_exercises", "user_id", A.id],
    ["workout_sessions", "user_id", A.id],
    ["exercise_records", "user_id", A.id],
    ["exercises", "owner_id", A.id],
    ["gym_memberships", "user_id", A.id],
  ];
  for (const [t, col, v] of reads) {
    const r = await B.client.from(t).select("*").eq(col, v);
    ok(
      !r.error && r.data.length === 0,
      `B reads A's ${t}: ${r.error ? "error " + r.error.code : r.data.length + " rows"}`,
    );
    const a = await anon.from(t).select("*").eq(col, v);
    ok(
      a.error || a.data.length === 0,
      `anonymous reads A's ${t}: ${a.error ? "denied" : a.data.length + " rows"}`,
    );
  }
  const allRecs = await B.client.from("exercise_records").select("id");
  ok(
    !allRecs.error && allRecs.data.length === 0,
    "B's unfiltered read of exercise_records returns nothing of A's",
  );
  const allSess = await B.client.from("workout_sessions").select("id");
  ok(
    !allSess.error && allSess.data.length === 0,
    "B's unfiltered read of workout_sessions returns nothing of A's",
  );

  // things that must keep working after the hardening migrations
  const rename = await A.client
    .from("profiles")
    .update({ display_name: "Audit a" })
    .eq("id", A.id)
    .select("display_name");
  ok(
    !rename.error && rename.data?.length === 1,
    "A can still edit their own profile (updated_at trigger works)",
  );
  const okSplit = await A.client.rpc("create_split", {
    p_name: "Audit rpc",
    p_template_key: "custom",
    p_days: [{ name: "D1", muscle_groups: ["back"], exercises: [shared[0].slug] }],
  });
  ok(!okSplit.error, `create_split still works for a normal routine (${okSplit.error?.code ?? "ok"})`);
  const bigSplit = await A.client.rpc("create_split", {
    p_name: "Audit big",
    p_template_key: "custom",
    p_days: Array.from({ length: 31 }, (_, i) => ({ name: "D" + i, muscle_groups: [], exercises: [] })),
  });
  ok(!!bigSplit.error, `create_split refuses 31 days (${bigSplit.error?.code ?? "NOT refused"})`);
  const myGym = await A.client.from("gyms").select("id,name,city,status").eq("id", gym.data.id);
  ok(
    !myGym.error && myGym.data?.length === 1,
    "A can still read their own pending gym (policy still works with column grants)",
  );

  // ───────────── B tries to write as / over A ─────────────
  console.log("\n== Outsider B cannot write to A's data ==");
  const inserts = [
    ["workout_splits", { user_id: A.id, name: "x" }],
    ["workout_sessions", { user_id: A.id, title: "x", session_date: today }],
    [
      "exercise_records",
      { user_id: A.id, session_id: session.id, exercise_id: shared[1].id, weight: 10, unit: "kg" },
    ],
    ["gym_memberships", { user_id: A.id, gym_id: gym.data.id }],
    [
      "exercises",
      {
        owner_id: A.id,
        name: "x",
        muscle_group: shared[0].muscle_group,
        equipment: shared[0].equipment,
        tracking_convention: shared[0].tracking_convention,
      },
    ],
    ["workout_days", { user_id: A.id, split_id: split.id, name: "x" }],
    ["workout_day_exercises", { user_id: A.id, day_id: day.id, exercise_id: shared[1].id }],
  ];
  for (const [t, row] of inserts) {
    const r = await B.client.from(t).insert(row).select();
    ok(
      !!r.error || !r.data?.length,
      `B inserts into ${t} as A: ${r.error ? "refused (" + r.error.code + ")" : "NOT refused"}`,
    );
  }
  // B writing into A's session as B's own row id
  const recB = await B.client
    .from("exercise_records")
    .insert({ user_id: B.id, session_id: session.id, exercise_id: shared[1].id, weight: 10, unit: "kg" })
    .select();
  ok(
    !!recB.error || !recB.data?.length,
    `B writes a record into A's session under B's own id: ${recB.error ? "refused" : "NOT refused"}`,
  );
  const viaRpc = await B.client.rpc("save_exercise_record", {
    p_session: session.id,
    p_exercise: shared[1].id,
    p_weight: 200,
    p_unit: "kg",
  });
  ok(
    !!viaRpc.error,
    `B saves a weight into A's workout through the function: ${viaRpc.error ? "refused" : "NOT refused"}`,
  );

  const upd = [
    ["workout_splits", { name: "hacked" }, "id", split.id],
    ["exercise_records", { weight: 1 }, "id", record.id],
    ["workout_sessions", { status: "cancelled" }, "id", session.id],
    ["profiles", { display_name: "hacked" }, "id", A.id],
    ["gyms", { name: "hacked" }, "id", gym.data.id],
    ["exercises", { name: "hacked" }, "id", custom.data.id],
  ];
  for (const [t, patch, col, v] of upd) {
    const r = await B.client.from(t).update(patch).eq(col, v).select();
    ok(!r.data?.length, `B updates A's ${t}: ${r.error ? "refused" : "0 rows changed"}`);
  }
  for (const [t, col, v] of [
    ["workout_splits", "id", split.id],
    ["exercise_records", "id", record.id],
    ["workout_sessions", "id", session.id],
    ["gym_memberships", "user_id", A.id],
    ["exercises", "id", custom.data.id],
  ]) {
    await B.client.from(t).delete().eq(col, v);
  }
  const still = await Promise.all([
    admin.from("workout_splits").select("name").eq("id", split.id).single(),
    admin.from("exercise_records").select("weight").eq("id", record.id).single(),
    admin.from("workout_sessions").select("status").eq("id", session.id).single(),
    admin.from("profiles").select("display_name").eq("id", A.id).single(),
    admin.from("gym_memberships").select("user_id").eq("user_id", A.id),
    admin.from("exercises").select("name").eq("id", custom.data.id).single(),
  ]);
  ok(
    still[0].data?.name === "Audit split" &&
      Number(still[1].data?.weight) === 77.5 &&
      still[2].data?.status === "draft" &&
      still[3].data?.display_name === "Audit a" &&
      still[4].data?.length === 1 &&
      !!still[5].data,
    "after B's update and delete attempts, all of A's rows are exactly as before",
  );

  // ───────────── a user cannot give themselves admin powers ─────────────
  console.log("\n== Admin-only fields ==");
  for (const patch of [
    { is_test_account: false },
    { account_status: "suspended" },
    { onboarding_completed_at: null },
    { wrepcheck_id: "WRC-HACKED1" },
  ]) {
    const r = await A.client.from("profiles").update(patch).eq("id", A.id).select();
    ok(
      !!r.error || !r.data?.length,
      `A edits own profile field ${Object.keys(patch)[0]}: ${r.error ? "refused (" + r.error.code + ")" : "NOT refused"}`,
    );
  }
  const g = await A.client.from("gyms").update({ status: "verified" }).eq("id", gym.data.id).select();
  ok(!!g.error || !g.data?.length, "A verifies their own gym: refused");
  const g2 = await A.client
    .from("gyms")
    .insert({ name: "Self verified " + rand(), city: "x", created_by: A.id, status: "verified" })
    .select();
  if (g2.data?.[0]) cleanup.gyms.push(g2.data[0].id);
  ok(
    !!g2.error || g2.data?.[0]?.status !== "verified",
    "A creates a gym already marked verified: refused or forced to pending",
  );

  // ───────────── the database enforces the product rules itself ─────────────
  console.log("\n== Rules enforced by the database ==");
  const dup = await admin
    .from("exercise_records")
    .insert({ user_id: A.id, session_id: session.id, exercise_id: shared[0].id, weight: 80, unit: "kg" });
  ok(!!dup.error, `a second record for the same exercise in one workout is refused (${dup.error?.code})`);
  const draft2 = await admin
    .from("workout_sessions")
    .insert({ user_id: A.id, title: "second draft", session_date: today });
  ok(!!draft2.error, `a second open workout is refused (${draft2.error?.code})`);
  for (const w of [0, -5, 2001]) {
    const r = await A.client.rpc("save_exercise_record", {
      p_session: session.id,
      p_exercise: shared[1].id,
      p_weight: w,
      p_unit: "kg",
    });
    // 0 is allowed only for added-load exercises; the others must be refused
    const allowedZero = w === 0 && shared[1].tracking_convention === "added_load";
    ok(
      allowedZero || !!r.error,
      `weight ${w} is ${r.error ? "refused" : "accepted"}${allowedZero ? " (added-load exercise may be 0)" : ""}`,
    );
  }
  const best = await A.client.rpc("save_exercise_record", {
    p_session: session.id,
    p_exercise: shared[0].id,
    p_weight: 60,
    p_unit: "kg",
  });
  const after = (
    await admin
      .from("exercise_records")
      .select("weight")
      .eq("session_id", session.id)
      .eq("exercise_id", shared[0].id)
      .single()
  ).data;
  const lowerIsBetter = shared[0].tracking_convention === "assistance";
  ok(
    lowerIsBetter ? Number(after.weight) === 60 : Number(after.weight) === 77.5,
    `saving a lower weight keeps the best (stored ${after.weight})`,
  );
  void best;

  // ───────────── friendships: only through the functions ─────────────
  console.log("\n== Friendships ==");
  const direct = await A.client
    .from("friendships")
    .insert({ requester_id: A.id, addressee_id: C.id, status: "accepted" })
    .select();
  ok(
    !!direct.error || !direct.data?.length,
    "A cannot create an accepted friendship by writing the table directly",
  );
  const self = await A.client.rpc("send_friend_request", { p_user: A.id });
  const selfRows =
    (await admin.from("friendships").select("id").eq("requester_id", A.id).eq("addressee_id", A.id)).data ??
    [];
  ok(
    selfRows.length === 0,
    `a request to yourself creates nothing (answer: ${self.error?.code ?? JSON.stringify(self.data)})`,
  );
  const req = await A.client.rpc("send_friend_request", { p_user: C.id });
  ok(!req.error, `A sends C a request through the function (${req.error?.code ?? "ok"})`);
  const row = (
    await admin
      .from("friendships")
      .select("id,status")
      .eq("requester_id", A.id)
      .eq("addressee_id", C.id)
      .single()
  ).data;
  ok(row?.status === "pending", `the request is pending (${row?.status})`);
  const bSees = await B.client.from("friendships").select("*");
  ok(!bSees.error && bSees.data.length === 0, "B (not part of it) sees no friendship rows");
  await B.client.rpc("respond_friend_request", { p_request: row.id, p_accept: true });
  const rowNow = (await admin.from("friendships").select("status").eq("id", row.id).single()).data;
  ok(rowNow?.status === "pending", `B cannot accept a request meant for C (status stays ${rowNow?.status})`);
  await A.client.rpc("respond_friend_request", { p_request: row.id, p_accept: true });
  const rowA = (await admin.from("friendships").select("status").eq("id", row.id).single()).data;
  ok(rowA?.status === "pending", `A cannot accept their own request (status stays ${rowA?.status})`);
  const upF = await A.client
    .from("friendships")
    .update({ status: "accepted" })
    .eq("requester_id", A.id)
    .select();
  ok(!!upF.error || !upF.data?.length, "A cannot accept their own request by editing the table");

  // ───────────── privacy matrix through the functions ─────────────
  console.log("\n== Privacy: stranger B, then friend C, look at A ==");
  const found = await B.client.rpc("search_members", { p_query: "audit_a" });
  const keys = new Set((found.data ?? []).flatMap((r) => Object.keys(r)));
  const FORBIDDEN = [
    "email",
    "phone",
    "contact",
    "password",
    "is_test_account",
    "account_status",
    "weight",
    "weight_kg",
  ];
  ok(
    !found.error && (found.data ?? []).length === 1,
    `B can find A by username (${found.data?.length ?? 0} result)`,
  );
  ok(
    ![...keys].some((k) => FORBIDDEN.some((f) => k.toLowerCase().includes(f))),
    `search results contain no private fields (columns: ${[...keys].join(", ")})`,
  );
  const prof = await B.client.rpc("member_profile", { p_user: A.id });
  ok(!prof.error, `a stranger can open A's profile card (${prof.error?.code ?? "ok"})`);
  ok(
    !/@|wreptrack\.test|77\.5/.test(JSON.stringify(prof.data ?? {})),
    "...and it contains no email address and no weights",
  );
  const cmpB = await B.client.rpc("compare_exercise", { p_friend: A.id, p_exercise: shared[0].id });
  ok(!JSON.stringify(cmpB.data ?? []).includes("77.5"), "B (not a friend) cannot compare lifts");
  const histB = await B.client.rpc("friend_exercise_history", { p_friend: A.id, p_exercise: shared[0].id });
  ok(!JSON.stringify(histB.data ?? []).includes("77.5"), "B cannot read A's exercise history");
  const anonCall = await anon.rpc("member_profile", { p_user: A.id });
  ok(!!anonCall.error, `an anonymous visitor cannot call member_profile (${anonCall.error?.code})`);

  // A finishes the workout and becomes C's friend
  const done = await A.client
    .from("workout_sessions")
    .update({ status: "completed" })
    .eq("id", session.id)
    .select("id");
  ok(!done.error && done.data?.length === 1, "A finishes the workout");
  const accept = await C.client.rpc("respond_friend_request", { p_request: row.id, p_accept: true });
  ok(!accept.error, `C accepts A's request (${accept.error?.code ?? "ok"})`);
  const since = "2000-01-01";
  const feedC = await C.client.rpc("friend_feed", { p_since: since });
  const feedText = JSON.stringify(feedC.data ?? []);
  ok(feedText.includes("Audit session"), "friend C sees that A trained (default: friends may see activity)");
  ok(!/77\.5/.test(feedText), "...but the feed contains no weights");
  const feedB = await B.client.rpc("friend_feed", { p_since: since });
  ok(!JSON.stringify(feedB.data ?? []).includes("Audit session"), "stranger B's feed shows nothing of A");
  const cmpC1 = await C.client.rpc("compare_exercise", { p_friend: A.id, p_exercise: shared[0].id });
  ok(
    !JSON.stringify(cmpC1.data ?? []).includes("77.5"),
    "friend C cannot see A's weights while weights are Only me (default)",
  );
  await admin
    .from("profiles")
    .update({ weights_visibility: "friends", charts_visibility: "friends" })
    .eq("id", A.id);
  const cmpC2 = await C.client.rpc("compare_exercise", { p_friend: A.id, p_exercise: shared[0].id });
  ok(
    JSON.stringify(cmpC2.data ?? []).includes("77.5"),
    "after A shares weights with friends, friend C can compare",
  );
  const cmpB2 = await B.client.rpc("compare_exercise", { p_friend: A.id, p_exercise: shared[0].id });
  ok(!JSON.stringify(cmpB2.data ?? []).includes("77.5"), "...but stranger B still cannot");
  await admin.from("profiles").update({ activity_visibility: "private" }).eq("id", A.id);
  const feedC2 = await C.client.rpc("friend_feed", { p_since: since });
  ok(
    !JSON.stringify(feedC2.data ?? []).includes("Audit session"),
    "when A sets activity to Only me, even friend C no longer sees it",
  );
  await admin
    .from("profiles")
    .update({ weights_visibility: "private", charts_visibility: "private", activity_visibility: "friends" })
    .eq("id", A.id);

  // ───────────── account deletion function ─────────────
  console.log("\n== Account deletion function ==");
  const anonDel = await anon.rpc("delete_my_account");
  ok(
    !!anonDel.error,
    `an anonymous visitor cannot call delete_my_account (${anonDel.error?.code ?? "NOT refused"})`,
  );
  const cDel = await C.client.rpc("delete_my_account");
  ok(!cDel.error, `a member can delete their own account (${cDel.error?.code ?? "ok"})`);
  const cGone = (await admin.auth.admin.getUserById(C.id)).data.user;
  const aStays = (await admin.auth.admin.getUserById(A.id)).data.user;
  const bStays = (await admin.auth.admin.getUserById(B.id)).data.user;
  ok(cGone === null && !!aStays && !!bStays, "...and only that member: the other accounts are untouched");
  const friendRows =
    (await admin.from("friendships").select("id").or(`requester_id.eq.${C.id},addressee_id.eq.${C.id}`))
      .data ?? [];
  ok(friendRows.length === 0, "...and their friendships went with them");

  // ───────────── auth data is not exposed ─────────────
  console.log("\n== Auth data and storage ==");
  const authSchema = await fetch(`${URL_}/rest/v1/users?select=*`, {
    headers: {
      apikey: ANON,
      Authorization: `Bearer ${(await B.client.auth.getSession()).data.session.access_token}`,
      "Accept-Profile": "auth",
    },
  });
  ok(
    authSchema.status >= 400,
    `the auth schema (emails) is not reachable through the API (HTTP ${authSchema.status})`,
  );
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const upOther = await B.client.storage
    .from("avatars")
    .upload(`${A.id}/audit-${rand()}.png`, png, { contentType: "image/png" });
  ok(!!upOther.error, `B cannot upload into A's avatar folder (${upOther.error?.message?.slice(0, 50)})`);
  const upHtml = await A.client.storage
    .from("avatars")
    .upload(`${A.id}/audit-${rand()}.html`, new TextEncoder().encode("<script>alert(1)</script>"), {
      contentType: "text/html",
    });
  ok(!!upHtml.error, `A cannot upload an HTML file as an avatar (${upHtml.error?.message?.slice(0, 50)})`);
  const mine = `${A.id}/${randomUUID()}.png`;
  const upOwn = await A.client.storage.from("avatars").upload(mine, png, { contentType: "image/png" });
  ok(!upOwn.error, `A can upload a PNG into their own folder (${upOwn.error?.message ?? "ok"})`);
  // avatar rules the database itself must enforce (a client can call Storage directly, skipping the app's checks)
  const odd = `${A.id}/anything-goes-${rand()}.png`;
  const upOdd = await A.client.storage.from("avatars").upload(odd, png, { contentType: "image/png" });
  known(
    !!upOdd.error,
    `A cannot upload under an arbitrary file name (${upOdd.error?.message?.slice(0, 40) ?? "NOT refused"})`,
  );
  await admin.storage.from("avatars").remove([odd]);
  const extra = [];
  let accepted = 0;
  for (let i = 0; i < 14; i++) {
    const path = `${A.id}/${randomUUID()}.png`;
    const r = await A.client.storage.from("avatars").upload(path, png, { contentType: "image/png" });
    if (!r.error) {
      accepted++;
      extra.push(path);
    }
  }
  known(
    accepted <= 9,
    `A cannot pile up unlimited avatar files (${accepted} of 14 accepted, plus 1 already stored)`,
  );
  await admin.storage.from("avatars").remove(extra);
  const badPath = await A.client
    .from("profiles")
    .update({ avatar_path: `${A.id}/../../x?y=1` })
    .eq("id", A.id)
    .select();
  ok(
    !!badPath.error || !badPath.data?.length,
    `A cannot save a strange avatar_path (${badPath.error?.code ?? "NOT refused"})`,
  );

  // gym creators must not be identifiable by other members
  await admin.from("gyms").update({ status: "verified" }).eq("id", gym.data.id);
  const peek = await B.client.from("gyms").select("id,name,created_by").eq("id", gym.data.id);
  ok(
    !!peek.error || peek.data?.every((g) => g.created_by === undefined || g.created_by === null),
    `B cannot read who created a verified gym (${peek.error?.code ?? JSON.stringify(peek.data?.[0]?.created_by ? "created_by LEAKED" : "hidden")})`,
  );
  const peekOk = await B.client.from("gyms").select("id,name,city").eq("id", gym.data.id);
  ok(!peekOk.error && peekOk.data?.length === 1, "B can still read a verified gym's public details");
  const del = await B.client.storage.from("avatars").remove([mine]);
  const stillThere = await admin.storage.from("avatars").list(A.id);
  ok(
    stillThere.data?.some((f) => mine.endsWith(f.name)),
    "B cannot delete A's avatar",
  );
  await admin.storage.from("avatars").remove([mine]);
  void del;
} catch (e) {
  fail++;
  console.log("ERROR", String(e.stack ?? e).slice(0, 500));
} finally {
  // ───────────── clean up everything this run made ─────────────
  for (const id of cleanup.gyms) await admin.from("gym_memberships").delete().eq("gym_id", id);
  for (const id of cleanup.gyms) await admin.from("gyms").delete().eq("id", id);
  for (const id of made) await admin.auth.admin.deleteUser(id);
  const left =
    (
      await admin
        .from("profiles")
        .select("id")
        .in("id", made.length ? made : ["00000000-0000-4000-8000-000000000000"])
    ).data?.length ?? 0;
  const gymsLeft = (await admin.from("gyms").select("id").like("name", "Audit Gym %")).data?.length ?? 0;
  const exLeft = (await admin.from("exercises").select("id").like("name", "Audit lift %")).data?.length ?? 0;
  console.log(`\nleft behind: ${left} users, ${gymsLeft} gyms, ${exLeft} custom exercises`);
  console.log(`\n${pass} passed, ${fail} failed, ${knownOpen} known open (see docs/SECURITY_NOTES.md).`);
  process.exitCode = fail ? 1 : 0;
}
