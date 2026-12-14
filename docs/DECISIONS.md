# Decision Log

Format: date · decision · why · alternatives considered. Append only.

### 2026-12-14 · Next.js 16 App Router + Supabase

Why: Server Components keep client JS small for phones; Supabase gives Postgres + Auth + Storage + RLS in one managed service.
Alternatives: Remix, custom Node API + Prisma (more code to secure).

### 2026-12-14 · Privacy enforced in Postgres (RLS + definer functions), not in UI

Why: a manipulated request can bypass UI checks, but cannot bypass the database.

### 2026-12-14 · Phone numbers stay in `auth.users` only

Why: avoids duplicating sensitive data; one place to protect.

### 2026-12-14 · Store weight as entered + generated `weight_kg`

Why: shows users exactly what they typed (e.g. 25 lb) while all comparisons/PBs use one canonical unit.

### 2026-12-14 · `assistance` tracking convention for assisted exercises

Why: on assisted pull-up / dip machines a LOWER number is progress; treating it like normal weight would show progress as decline.

### 2026-12-14 · Weights and charts private by default

Why: spec says friends must never automatically access private exercise records. Activity ("completed Back + Biceps") defaults to friends. _(Pending owner confirmation.)_

### 2026-12-14 · Exercise art as generated original SVG

Why: 72 consistent, original, faceless illustrations with no licensing risk; vector is smaller and sharper than WebP.
Trade-off: stylised geometric figures, not painterly anatomy. `illustration_path` allows swapping in commissioned WebP/AVIF later.

### 2026-12-14 · Community count via SECURITY DEFINER function + 5-minute shared server cache

Why: returns only one integer; browser never gets access to profiles; one DB query per 5 min regardless of traffic.

### 2026-12-14 · Project skill named `/wrt-security-review` (not `/security-review`)

Why: Claude Code already ships a built-in `/security-review`; a clash would make one of them unreachable.

### 2026-12-14 · Offline: only workout drafts, idempotent upserts

Why: spec asks not to over-engineer sync; `(session_id, exercise_id)` + max semantics makes replays safe.

### 2026-12-14 · Compact monogram (no barbell plates) for headers

Why: at ≤36px the plates crowded the letters; dropping them makes "WR" legible. Full mark stays for large uses and app icons.

### 2026-12-14 · Phase 1 ships section shells and a loading-only member badge

Why: spec forbids fake numbers and fake functionality; empty states say plainly what arrives later.

### 2026-12-14 · Used shadcn's `cn` package and Base UI button primitive

Why: that is what the current shadcn CLI generates; kept rather than swapping to clsx + tailwind-merge.

### 2026-12-14 · Sign-up order: phone OTP first, then password

Why: matches the spec (details → OTP → password). Supabase `signInWithOtp` creates the user, `verifyOtp` signs them in, `updateUser({password})` sets the password. Details typed in step 1 travel in an httpOnly cookie (never the URL) and are written to `profiles` only after the phone is verified.
Edge case: registering with a phone that already belongs to a finished account just signs that person in (they proved phone ownership) and never overwrites the existing profile.

### 2026-12-14 · Login is phone + password only (Phase 2)

Why: simplest secure path. Username login would need a server-side username→phone lookup; revisit if wanted.

### 2026-12-14 · Onboarding order: gym → photo → goal & unit → privacy; workout split moves to Phase 3

Why: splits need the workout tables built in Phase 3. `complete_onboarding()` verifies phone confirmed + password set + username + gym membership from trusted data.

### 2026-12-14 · Avatars uploaded through a server action

Why: file size and real type (magic bytes) are verified on the server instead of trusting the browser; the browser only pre-shrinks to 512px WebP to save mobile data.

### 2026-12-14 · Proxy is an optimistic check; every page verifies again

Why: Next.js docs say Proxy is not an authorisation layer. `AuthGate` calls `auth.getUser()` (asks the Auth server) behind Suspense.

### 2026-12-14 · Dev login bypass (TEMPORARY — remove before launch)

Why: SMS needs a paid provider, and testing every screen behind a code is slow.
How it is locked: works only when ALL are true: `NODE_ENV=development` (`next dev`), `DEV_BYPASS_LOGIN=true` in `.env.local`, not on Vercel, a service key is present, and the request host is localhost. Production builds ignore it. Each login sets a fresh random password, so no permanent known password exists. Test users (`dev-tester-N@wreptrack.test`, fictional +1 555 01xx numbers) are flagged `is_test_account = true`, so they are never counted as members.
Caveat: the test users live in the same Supabase project that will go live, so they must be deleted before launch.
**To remove:** (1) delete `src/features/dev-bypass/`; (2) delete the lines marked `DEV-BYPASS` in `src/app/(auth)/login/page.tsx` and `register/page.tsx`; (3) remove `DEV_BYPASS_LOGIN` from `.env.local` / `.env.example`; (4) run in the Supabase SQL editor: `delete from auth.users where email like '%@wreptrack.test';` (profiles and their data cascade); (5) `git grep DEV-BYPASS` must return nothing.

### 2026-12-14 · Lessons from the first live database test (Phase 2)

- **RLS loops**: two policies that query each other's table (gyms ↔ gym_memberships) make Postgres fail with 42P17 "infinite recursion", even if the logic would end. Break the loop with a small `SECURITY DEFINER` helper (`can_join_gym`). Rule: a policy may query another table only if that table's policies do not query back.
- **Column grants vs `upsert`**: `upsert` also writes the key column. Our grants let members change only `gym_id`, so we use update-then-insert (`setMyGym`).
- **Supabase does not auto-grant** table access to `service_role` in this project: grant explicitly in migrations (migration 2).
- **Next 16 + Supabase**: Supabase reads the time inside auth calls; after `cookies()` Next requires `await io()` first (done once in `createClient`).
- **Usernames** are compared with `lower(...)` in SQL; the citext operator is not found when `search_path = ''`.
- **CLI**: this Supabase CLI version targets a local DB unless `--remote` is given. Our only project is labelled "production" even while we test, so every migration is applied to it deliberately and previewed with `--dry-run` first.

### 2026-12-14 · Sign-in by EMAIL instead of phone (supersedes the phone decisions above)

Owner decision. Why: SMS needs a paid provider and per-message cost; email is free, works with Gmail and any provider, and Supabase email auth is built in.
Flow is unchanged in shape: details → emailed code (`signInWithOtp({email})` / `verifyOtp(type: "email")`) → password → onboarding. Login is email + password. An email that already has a finished account just signs in.
Consequences: `complete_onboarding()` and the member-count rule use `email_confirmed_at`; `phone_discoverable` and phone lookup removed; the privacy step has one fewer toggle. Phone can return later as an optional extra (needs an SMS provider).
Known limits: Gmail treats `a.b@gmail.com`, `ab@gmail.com` and `ab+x@gmail.com` as one inbox but Supabase sees different addresses; built-in mailer only reaches team addresses (custom SMTP needed before launch).

### 2026-12-14 · Phase 3 design choices

- **Catalogue seeded now, art later.** Assigning exercises to days needs the `exercises` table, so migration 7 seeds all 72 shared exercises (name, muscle, equipment, weight convention, search aliases). Descriptions and illustrations arrive in Phase 4; until then tiles show the muscle group instead of pretend artwork. `src/content/exercise-catalog.ts` mirrors the seed so tests and the art work share slugs.
- **Routine = split.** A user can own up to 10 routines and has exactly one active; the Workout page shows the active routine's days. Single-day templates (Back + Biceps, …) are routines with one day. Days and exercises are reordered with up/down buttons (44px, no drag-and-drop) which work without JavaScript and on every phone.
- **Atomic template creation.** `create_split` builds a routine, its days and exercises in one database transaction, running as the caller (security invoker) so row-level security still applies.
- **Gym member count** is exposed per gym as one integer via `gym_member_count` (same eligibility as the global counter, test accounts excluded). The spec lists it under gym information; the separate "members in my gym" header counter stays out of the MVP.
- **Gym verification** has no admin screen yet: verify a gym in the Supabase table editor (set `status = 'verified'`). Until then new gyms are visible only to the member who added them.
- **Workout-split choice during onboarding** stays out; users choose a routine from the Workout page.

### 2026-12-14 · Phase 4 design choices

- **Illustrations are generated SVGs, not WebP/AVIF.** The spec allows "WebP or AVIF where suitable". Vector line art is smaller (3–7 KB), sharp at every size and needs no image optimiser, so `next/image` is used with `unoptimized`. Honest limit: they are stylised side-view figures, not anatomical paintings; they can be replaced file by file.
- **Custom exercises derive the weight rule from the equipment** (barbell/EZ/Smith = total, dumbbell = one dumbbell, cable/machine = stack, bodyweight = added load) plus an "assisted" tick. Muscle, equipment and convention are LOCKED after creation (the database refuses to update them) because changing them would silently change what saved weights mean. Only name and note are editable.
- **Deleting a custom exercise removes it from routines** (the FK is now `ON DELETE CASCADE`). This is safe because a routine only references an exercise. When Phase 5 adds saved weights, those records must NOT cascade: they will restrict deletion and the UI will offer to archive instead.
- **"Recently used" moves to Phase 5.** It needs saved weights to be meaningful; faking it from routine assignments would mislead. The library already has the query shape (`searchExercises`) it will plug into.
- **No exercise art for custom exercises.** They show the steel muscle tile; no pretend artwork.
- **Descriptions are stored in the database** (migration 9), written in original wording, <= 300 characters, no medical or load claims.
- **Browser layout checks use Playwright with the system Edge** (`channel: "msedge"`) so nothing is downloaded. Hidden/off-screen iframes must not be used for layout checks (streamed content never arrives there).

### 2026-12-14 · Real email codes are live (Gmail SMTP)

- Supabase custom SMTP is on, sending through a personal Gmail with an App Password (typed only into the Supabase dashboard; never stored in the repo). The 6-digit code length and code-style templates in `ops/supabase-auth/` are pushed. Verified by the owner: a real code email arrived and registration worked.
- A university (Workspace) account was tried first and failed ("Error sending confirmation email"): such accounts often block App Passwords and can be closed after graduation.
- **Before launch:** switch to a sending service on the project's own domain (Resend or Brevo); Gmail allows about 500 emails a day and mail can land in spam. Keep the Supabase hourly email limit raised only as far as needed.

### 2026-12-14 · Phase 5 — workout logging decisions

- **One open draft per user** (partial unique index). Starting the same day's workout again resumes it; a different day's draft must be finished or discarded first (the app says so). Several workouts per day are allowed once the earlier ones are finished (limit 20).
- **Saving keeps the BEST weight; "Correct" sets an exact value.** Best = higher, except assisted exercises where **lower assistance is better** (deliberate refinement of the older wording "re-saving keeps the HIGHER weight"; CLAUDE.md updated). A lower value typed into Save is _kept out_ with a clear message; the user lowers it on purpose through "Wrong number?".
- **Comparison uses kilograms** (`weight_kg`), so 100 lb (45.36 kg) is correctly lower than 47 kg. Values are stored and shown as entered.
- **"Previous" = the most recent completed session before this one** that has the same exercise, ordered by `(session_date, started_at)`. Drafts and cancelled sessions never count. An earlier workout never sees a later one.
- **Cancelled = discarded draft**, never counted, never reopened. "Discard" asks for confirmation.
- **Corrections on finished workouts are allowed** (owner only; typos happen), new exercises are not. The last record of a completed workout cannot be removed (it would leave an empty completed workout); delete is blocked by a trigger.
- **The title is copied from the day by the database**, and deleting a day keeps its workouts (link cleared, title kept). Found by the two-user test: the first version blocked the clear; fixed in migration 12.
- **`exercise_records.exercise_id` is NO ACTION, deferred to commit** (first RESTRICT; changed in migration 13). A custom exercise with saved weights cannot be deleted (the page explains why); history is never silently destroyed. RESTRICT was wrong: it made **account deletion fail** for anyone who had logged a custom exercise (found by the independent review, reproduced, fixed).
- **Session date = the phone's local date** (the server accepts ±1 day of UTC, so a user in Bangladesh logging after midnight local is dated correctly).
- **Friends' read access is not added yet.** Sessions and records are owner-only until Phase 9, which adds narrow SECURITY DEFINER functions that honour the privacy settings.
- **Not in Phase 5 (by design):** progress chart (Phase 6), calendar and consistency (Phase 7), history view and reports (Phase 8), offline drafts and `client_mutation_id` (Phase 10). "Recently used exercises" is deferred to Phase 6, where the same history query powers the chart.
- The KG/LB switch uses two toggle buttons and a hidden field instead of radio buttons: a form reset after saving un-checked the radios while the screen still showed the old unit.
- **Independent review (migrations 11/12 + actions):** nothing exploitable across users. Fixed in migration 13: complete-vs-remove race (empty completed workouts), double-tap on Save, account deletion, rounding. Fixed in code: "WORKOUT COMPLETED" banner only on completed sessions, last-record query always returns the newest, unknown exercise rule hides the change instead of guessing, discard wording.
- **Accepted for now (documented):** (a) `session_date` is client-chosen within ±1 day, so a user could backdate or stack sessions to game their own consistency; Phase 7 will count distinct days and may cap completed sessions per day; (b) corrections on finished workouts leave no audit trail, so before leaderboards and the friend feed (Phase 9) add an `edited_at` marker or a correction window; (c) a session without a day (not creatable from the app today) could carry a free title, so Phase 9 must force titles from the day before friends can see them; (d) shared exercises marked inactive would vanish from a user's history, so no exercise is inactive today and the policy must be widened before one is; (e) the weight is checked by `parseWeight` plus the database, not by a Zod schema.

### 2026-12-14 · Phase 6 — progression decisions

- **Recharts, loaded only where it is drawn.** The chart is a client component imported with `next/dynamic` (`ssr: false`) from a tiny wrapper, so no other page downloads it (checked: one lazy chunk). Animation is off (reduced motion and speed).
- **Straight lines, never smoothed.** A curve would imply weights between two workouts that were never lifted. The X axis is a real time axis, so gaps look like gaps. The Y axis is padded above and below so the lowest weight is never clipped or hidden.
- **Stats use the whole history, the range only narrows the chart and list.** Latest, previous, change and personal best always mean "your previous completed workout with this exercise", exactly as the spec requires, whichever range is selected.
- **Personal best = the earliest workout that reached the best value** (highest, or lowest assistance for assisted exercises). A **record** is a workout that beat every earlier one; the first workout is the baseline, not a record.
- **Units:** the chart axis and differences use the person's preferred unit (compared in kg); each history row shows what was typed ("100 lb") plus the equivalent ("≈ 45.36 kg").
- **Range cut-offs use the phone's local date** (taken after load so the first paint matches the server). 7D and 30D count days; 3M and 6M count calendar months. Default range is ALL, so a new user always sees all their points.
- **History is paged in the browser** (ten rows, "Show more"). The query loads at most the latest 1,000 workouts per exercise, one tiny row each; the screen says so if that limit applies.
- **Recently used = from completed workouts only** (never from routines), newest first, shown only on the plain list. Done with two queries and no database change.
- **Two workouts on the same date** both appear (same x position); only the best and latest points get a label then.

### 2026-12-14 · Phase 7 — Home and member counter decisions

- **The counter is a database function that returns one integer** (`verified_member_count`, SECURITY DEFINER, `search_path = ''`, EXECUTE for `anon` and `authenticated`). The browser never reads profiles or auth data. It counts an account only when its email is confirmed (trusted `auth.users`), the auth user is not deleted, onboarding is finished, `account_status = 'active'` and `is_test_account = false`. Counting by primary key makes each account count once. (Phone verification was replaced by email verification on 2026-12-14, so the spec's "verified contact" means a confirmed email.)
- **Cached once for everyone, 5 minutes** (`use cache`, `cacheLife` revalidate 300 s, expire 900 s, tag `community-count`) with a cookie-less client, so the database is asked about once per 5 minutes per server, not per page view. A failure throws inside the cached function so nothing wrong is ever stored; the wrapper turns it into "hide the badge". The header slot calls `connection()` first so no number (or temporary failure) is baked into the build-time page snapshot.
- **Dev mode does not cache between full reloads** (it queried the database on every load); production does (measured: 1 query for 10 page loads). Judge caching on a production build only.
- **"Today", the week and the month come from the phone**, because a workout's date is the phone's local date (a server in UTC would roll the week over at the wrong hour for Bangladesh). The server sends its UTC date only for the first paint; the browser then switches to its own date.
- **Consistency counts completed workouts, not days**: `min(completed this Monday–Sunday week / weekly target, 1) × 100`, rounded. Two workouts on one day count as two.
- **No "rest day" state.** The spec says users must not be forced into a weekly schedule, so a calendar day is either "workout completed" (filled) or blank. We never claim a blank day was a planned rest or a missed day.
- **Records on Home use the same definition as the exercise page**: strictly better than every earlier workout (assisted = lower); the first time is a baseline. It is computed in SQL (`recent_progress`) so Home needs one small query instead of downloading all history. It is SECURITY INVOKER with an explicit `auth.uid()` filter on top of RLS, covers the last 30 days, and returns at most 200 rows.
- **Calendar window:** the last 12 months of completed workouts (max 1,000 rows) are loaded once, and month navigation happens in the browser.
- **Accepted for now (Phase 7 review):** the anon-callable count can be hit directly at database cost (public number, MVP scale); records of an admin-deactivated exercise vanish from Home; window tiebreaker on `s.id`. All listed in `docs/SECURITY_NOTES.md` with the plan.

### 2026-12-15 · Phase 8 — Progress report decisions

- **One report = one calendar month**, chosen with `?month=YYYY-MM` links (server-rendered, shareable, no client state). The value is validated by `parseMonthParam` BEFORE any query; anything invalid, in the future or before 2020 becomes the current month.
- **"Improved / unchanged / reduced" compares the last weight of the month with the last weight before the month.** If the first record of the month has no earlier workout, the exercise is "First time" and is never compared with anything. A lower weight is always shown with its exact difference; the best weight of the month stays visible next to the last one.
- **Consistency for a month = average of the weekly consistency of the FINISHED Monday–Sunday weeks** that touch the month (an edge week counts all its days, even those in the neighbouring month, so the target is judged fairly). The week still running is shown but not averaged; with no finished week yet the card shows "—", not 0%. A finished week with no workouts IS a real 0%.
- **Records of the month use the same definition as Home and the exercise page** (strictly beats every earlier workout; assisted = lowest). The database function `records_between` returns each record with its previous weight and best-before; the UI never recomputes history.
- **Month-to-month comparison** is a plain count of completed workouts versus the month before, in words and a ▲ ▼ = symbol. If the earlier month cannot be loaded the comparison is hidden (never "0 before").
- **Queries filter on my own user id explicitly** in addition to row-level security (reviewer suggestion), so a future friends/feed policy cannot leak other people's workouts into my report.
- **The server's UTC date decides "current month/week"** (documented limit: it can differ from the phone's date for a few hours around midnight, in the safe direction for Bangladesh: a finished week may stay "in progress" a little longer, never the reverse).

### 2026-12-15 · Phase 9 — Friends and social decisions

- **Other people's data is read ONLY through database functions** (migration 16), never through the tables. `workout_sessions` and `exercise_records` keep their owner-only rules; the old plan of adding "friends may read completed rows" policies was dropped because a policy cannot hide the weight column or enforce charts-versus-weights separately, while a function returns exactly the fields allowed (CLAUDE.md rule: cross-user reads through narrow SECURITY DEFINER functions).
- **Nobody writes `friendships` directly.** `send_friend_request`, `respond_friend_request` and `remove_friendship` are the only way, so limits, "both people must be onboarded and active", the one-row-per-pair rule and the advisory locks cannot be bypassed.
- **Asking someone who already asked me accepts at once** (no two pending rows for one pair). **Declining deletes the row silently**: the sender is never told, and may ask again later. **No "block" or "report" yet** (documented limit, candidate for a later phase).
- **Limits:** 200 friends and 30 unanswered outgoing requests per person, to keep the feed, leaderboard and request spam bounded.
- **Search finds a person by the START of a username (3+ characters) or an EXACT WRepCheck ID**, never by email, name or phone (phone sign-in is out). Characters are LIKE-escaped, results capped at 10. Any signed-in member can therefore look up usernames: this is the accepted trade-off for a friend finder; the WRepCheck ID exists so a person can be found without guessing usernames. Dev test accounts are searchable on purpose so the two test users can friend each other (the counter still excludes them).
- **Four separate privacy levels** (profile details, activity, weights, charts: private / friends / public) plus "gym discoverable". Weights and charts are independent but a chart needs weights too. **Friends never automatically gain access to weights**: the defaults are profile = friends, activity = friends, weights = private, charts = private (still awaiting the owner's confirmation). `public` means everyone signed in, not only friends.
- **Custom exercises are never shared**: comparison functions only touch shared exercises (`owner_id is null`).
- **The weekly ranking is consistency only**: `min(completed this Monday–Sunday week / that person's own weekly target, 1) × 100`. The database returns counts and targets; the percentage and the order (ties share a rank; then more workouts; then name) are computed in the app. Weight never enters a ranking. Only me and friends who share their activity appear.
- **The feed shows who trained, which workout and when, never weights.** Completed workouts only; last 7 days on screen (the function allows 30).
- **Comparing is done in kilograms and shown in MY unit**; for assisted exercises LESS assistance counts as ahead. The words always come with the ▲ ▼ = symbol (no colour).
- **Week, "today" and "yesterday" on the Friends page use the server's UTC date** (same documented limit as Phase 8; Bangladesh is UTC+6).
- **Notifications are NOT built.** The header bell is still inactive; requests are visible on the Friends page. The `user_notifications` table in the plan stays unbuilt until it is needed.
- **Review fixes (migration 17):** usernames are matched case-insensitively (the column is citext, so it keeps the capitals typed); the friend cap is checked for both people with locks taken in sorted order; a pending gym is never shown on a profile; discovery needs a finished, active caller. **Accepted:** no search or re-request rate limit yet, WRepCheck ID is not a secret, charts reveal training dates, the weekly goal shows on the ranking (see SECURITY_NOTES).

### 2026-12-15 · Phase 10 — Mobile and PWA decisions

- **Offline = saving a weight, nothing more.** The spec warns against complicated offline sync. Only "Save weight" is queued, because the server's save keeps the BEST weight and is safe to repeat. Correct, Delete, Complete and Discard are NOT queued: replaying them out of order could undo something. They show the normal "no connection" error.
- **No second storage engine.** The queue lives in the phone's `localStorage` (a few small entries, hard cap of 100), not IndexedDB: simpler, synchronous, enough for this volume. The `client_mutation_id` idea in ARCHITECTURE §7 is replaced by the idempotent save itself.
- **The service worker keeps only public static files** and one offline page. Pages, server answers and personal data are never cached, so a shared phone cannot show someone else's data offline. The offline page is a plain static file so it can always be served.
- **Production only:** the worker is not registered in `npm run dev`, because a dev worker serves stale files and confuses debugging.
- **One status bar for the whole signed-in app** (OFFLINE DRAFT / SAVING / SYNC FAILED / Offline) so waiting weights go out as soon as ANY page is open.
- **Queue entries carry the user id** and are only sent by that account. After logout the entries stay (not lost) and wait for that same person.
- **A refused weight is never discarded silently:** it stays on the phone as SYNC FAILED until the person presses Retry or Discard.
- **Install:** a button on Profile uses the browser's install offer when it exists; iPhone has no such offer, so a how-to is shown. Nothing nags on every page.

### 2026-12-15 · Phase 11 — audit decisions

- **The audit is a script, not a one-off.** `tools/audit/db-audit.mjs` re-checks the live rules (RLS, grants, functions, privacy) with throwaway users, so any later migration can be re-audited in minutes. A finding is reproduced by a failing check first, then fixed.
- **A failed hardening step is rolled back, not patched blind.** Migration 18's stricter avatar upload policy made every upload fail; migration 19 restored the original rule rather than guessing again on the live database. The stricter rule waits for a scratch project (open item 1 in SECURITY_NOTES).
- **CSP allows `'unsafe-inline'` scripts/styles.** Next.js writes inline start-up scripts; a nonce would force every page to render per request and break our caching. The policy still blocks any script from another site, framing and form posts elsewhere. Revisit if the app stops using cached components.
- **Session cookies are HttpOnly** because no code in the browser needs them (there is no browser Supabase client). If one is ever added, this must be reconsidered deliberately.
- **A suspended account is signed out by the app** (`/auth/unavailable`) and cannot log in; database-level enforcement waits for an admin tool.
- **e2e tests make their own accounts** through the service key in `.env.local` (never the dev-bypass, which will be deleted before launch).

### 2026-12-15 · Phase 12 — deployment decisions

- **"Live" is not "launched".** The site stays on Vercel Hobby and Gmail SMTP for friend testing. Public launch waits for the blockers in `docs/LAUNCH_CHECKLIST.md` (backups, forgot password, account deletion, real email sender, CAPTCHA, key rotation, removal of the dev login, commercial hosting plan).
- **Error pages show a reference number, never technical details.** The number is the Next.js error digest, which matches the entry in Vercel's server logs.
- **Health check touches no database.** `/api/health` only says the app answers; it cannot be used to put load on Supabase.
- **No outside monitoring service is connected** without the owner's approval; free Vercel and Supabase logs are the monitoring for now.
- **Dev bypass removal is the owner's call.** It is the owner's fast test login, so it is removed on the owner's go, not automatically.

### 2026-12-15 · Forgot password, account deletion and data export

- **Reset uses the same code emails as sign-up** (`signInWithOtp` with `shouldCreateUser: false`), so there is no second email template and no link to click. The answer is identical for unknown addresses.
- **Deletion goes through a database function, not the service key.** `delete_my_account()` deletes only the caller, so the app needs no secret key for it and the dev bypass (the only other user of the key) can be deleted without breaking it. Avatar files are removed first through the Storage API because SQL cannot remove the files safely.
- **Typed DELETE + password** protects against accidents and borrowed phones.
- **Data export postponed:** spec §22 lists it, but it is a privacy-law convenience, not needed for a friends-and-gym launch; revisit before opening to countries with data-portability rules.

### 2026-12-15 · Dev login bypass removed

The owner asked for the dev login to be removed now. Done: code, admin client, page hooks and the `.env.example` / `.env.local` setting are gone; build output contains no trace; 219 unit tests and 23 Playwright tests pass without it (the tests make their own throwaway accounts). The two Dev tester accounts remain in the database until the owner says go, because deleting accounts is a data deletion. To test the live site, use a normal account with email and password.

### 2026-12-15 · Dev tester accounts deleted

At the owner's request the two `@wreptrack.test` accounts (dev-tester-1 and dev-tester-2) were deleted from the live database by exact id and email. Their sessions, records and one friendship (with the owner's own account) cascaded away. Verified afterwards: 0 test users, 0 test profiles, 0 leftover sessions/records/friendships, 5 real accounts remain, the verified member count is unchanged at 4. Two pending test gyms they had requested ("Test Iron Gym", "Steel Works Gym") were left without an owner or members, then deleted at the owner's request the same day (guarded: only if still pending, ownerless and empty).

### 2026-12-15 · Supabase secret key rotated

The old secret key (named `default`) had been visible in a screenshot, so it was replaced: the owner created a new secret key named `local_tools`, Claude wrote it into the git-ignored `.env.local` through the Supabase CLI without printing it, the database audit (102 checks) and four Playwright tests passed with it, and only then did the owner delete the old key. The Supabase key list now shows the legacy `anon`/`service_role` pair, the publishable key and `local_tools`. Key names may contain only lowercase letters, digits and underscores. The live site never used the secret key.
