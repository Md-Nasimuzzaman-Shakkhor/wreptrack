# WRepTrack — Security Notes

## Authentication

- Supabase Auth, email + password. Sign-up emails a one-time code; the account is usable only after `email_confirmed_at` is set.
- Login is email + password. The error message is identical for unknown email and wrong password (no account enumeration). Username login is a possible later addition.
- Sign-up: emailed code first, then password. The profile identity (username, name) is written only after the email is verified. An email that already has a finished account signs in instead of creating a second profile.
- Sessions in HTTP-only cookies via `@supabase/ssr`; refreshed in the Next.js proxy.
- Supabase Auth's built-in rate limits for OTP/sign-in stay on; captcha (Turnstile) can be enabled in Supabase if abuse appears.
- Dev: the temporary dev login was removed on 2026-12-15 (see DECISIONS.md). Real email codes need the Supabase email template to include the code, and custom SMTP before launch (built-in mailer only reaches team members and is heavily rate-limited).
- Email verification proves control of an inbox, not legal identity. Gmail ignores dots and "+tags", so one inbox can have many addresses: a known limit for unique-account counting, to revisit in Phase 11.

## Authorisation

- RLS on every table; policies listed in DATABASE_SCHEMA.md. Defaults deny.
- Privacy enforced in SQL (`can_view`), never only in React.
- SECURITY DEFINER functions: `set search_path = ''`, schema-qualified names, `revoke all ... from public`, explicit
  grants, return the minimum columns. Every one is reviewed by the DB/security reviewer agent.
- Admin-only columns (`is_test_account`, `account_status`, gym `status`) excluded from `authenticated` UPDATE grants.

## Secrets

- Browser gets only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (safe because of RLS).
- `SUPABASE_SERVICE_ROLE_KEY` (secret key) used only in `src/lib/supabase/admin.ts` with `import 'server-only'`,
  for account deletion. Never logged, never in chat, never committed.
- `.env*` git-ignored; `.env.example` holds placeholders.

## Privacy

- Email addresses never leave `auth.users` except to their owner (own profile, masked on the verify step).
- Search returns a minimal card (username, display name, avatar, WRepCheck ID).
- Weights and charts default to **private**; friends see them only if the owner opts in.

## Input & uploads

- Zod validation in every Server Action; DB check constraints as the last line of defence.
- Avatars: client resize → WebP; Storage bucket enforces ≤ 2 MB and MIME allow-list; path bound to `auth.uid()`.

## Rate limiting

- Auth: Supabase built-ins.
- App actions: **no per-user rate limiter exists yet** (an earlier version of this note promised a `check_rate_limit()` function; it was never built). What exists today are COUNT caps inside the database: 10 routines, 60 records per workout, 30 custom exercises, and for friends 30 unanswered outgoing requests and 200 friends. Search, profile lookups and re-sending a declined request are not rate-limited (see "Phase 9" below). Add a small per-user counter in Postgres in Phase 11 if abuse appears.

## Account lifecycle

- Export: `/api/export` returns the user's own profile, splits, sessions, records, friendships as JSON.
- Deletion: re-authentication → server action with service role deletes the auth user; cascades remove all personal rows;
  avatars removed from Storage.

## Backups & monitoring

- Supabase daily backups (Pro plan adds PITR). **As of 2026-12-15 this project reports no restorable backup** (`pitr_enabled: false`, zero backups listed): see LAUNCH_CHECKLIST blocker 7. Vercel + Supabase logs; optional Sentry needs owner approval.

## Review cadence

Run the `/wrt-security-review` project skill and the DB/security reviewer agent after Phases 2, 5, 7, 9 and before release.

## Open items after Phase 2 (from the independent security review)

Fixed already: username case check, reserved/blank usernames, gym-name squatting cap, rejected gyms, suspended accounts finishing onboarding, sign-up cookie cleared on logout.

Still open (decided, scheduled):

1. **Email-code abuse** (medium; was "SMS pumping"): `startRegistration` and `resendOtp` have no CAPTCHA or per-IP/per-email throttle, and unverified addresses create `auth.users` rows (and could be used to spam someone with codes). Fix before real SMS is switched on (Phase 11, or when the SMS provider is chosen): CAPTCHA, tight Supabase SMS rate limits, restricted country list, periodic purge of unconfirmed users.
2. **Login brute force** (low): relies on Supabase built-in limits; add CAPTCHA after repeated failures (Phase 11).
3. **Avatar uploads** (low): the Storage policy allows any object name under the user's own folder. Plan: restrict the name pattern, re-encode server-side, per-user quota (Phase 11). Note: the `avatars` bucket is public and URLs contain the user id, so a private profile's photo is still reachable if its URL is known.
4. **Code-only sign-in** (info): anyone who can read the inbox of a finished account's email is signed in, so the inbox is the root credential. Normal for email-code apps; documented.
5. **Dev login bypass** (temporary): cannot run in a production build or off localhost, but it writes into whatever Supabase project `.env.local` points at, and that project is currently labelled "production". Use a separate dev project before real users exist, and remove the bypass before launch (see DECISIONS.md).

## Phase 3 review (2026-12-14, independent read-only reviewer + 32-check two-user test)

No cross-user read or write path found. Fixed: object-prototype keys (`constructor`, `__proto__`) in the preset lookup and the error banner (code); member-count rule and limit race (migration 8). Accepted for now: adding a day from a preset is not one transaction (a failed clean-up could leave an empty day the user can delete); names are charset-checked in the app only (add a DB check if names are ever rendered outside React). Phase 4 note: `exercises.owner_id` cascade vs `workout_day_exercises.exercise_id` restrict must be reconciled before account deletion is built.

## Phase 5 review (2026-12-14, two-user live test)

- Sessions and records are owner-only (RLS + composite foreign keys); the app role can insert only a few columns and update only `status` (sessions) or `weight`/`unit` (records). The database sets title, timestamps and completion time itself.
- Writes go through `save_exercise_record` (SECURITY INVOKER, so RLS still applies, `search_path = ''`, EXECUTE for signed-in users only) and triggers that enforce the state machine, limits (20 sessions per day, 60 records per session) and ranges. Advisory locks stop simultaneous requests from slipping past the limits.
- Found and fixed by the test: a negative weight was refused only by a later check (now validated in the function), and deleting a day was blocked by the session guard (migration 12).
- Open: friends get no access yet (Phase 9 will add narrow definer functions honouring privacy settings).
- **Independent read-only review done (no cross-user path found).** Findings fixed in migration 13: race between completing and removing the last record, double-tap on Save, and account deletion failing for users with a logged custom exercise (reproduced first). Accepted and written down in DECISIONS: client-chosen session date (±1 day), no audit trail for corrections (needed before Phase 9), free titles when there is no day (not creatable from the app), inactive shared exercises.
- Account deletion cascade verified: profile, sessions, records and custom exercises all go; nothing is left behind.

## Phase 7 — member counter and Home (2026-12-14)

- **`verified_member_count()` is deliberately callable by `anon` and `authenticated`.** It is SECURITY DEFINER with `search_path = ''`, schema-qualified names, and returns ONE integer: no row, email or id ever leaves the database. It cannot be inflated by a normal user: `is_test_account`, `account_status` and `onboarding_completed_at` are outside the column grants, `complete_onboarding()` requires a confirmed email, and the count is per profile primary key. The number is public information, so exposing it is not a privacy risk.
- **`recent_progress(days)` is SECURITY INVOKER and signed-in only.** RLS applies and the function also filters on `auth.uid()`, completed workouts only, last 1–366 days, at most 200 rows. Checked live: another user gets nothing, a logged-out caller is refused, drafts never appear.
- **The shared 5-minute cache holds only the integer** (no arguments, no cookies, no per-user data), and a failure is thrown so it is never cached.
- **Independent read-only review: no exploitable issue.** Accepted low-severity items:
  - _L1 cost:_ anyone with the public key can call the count function directly (bypassing our cache); each call joins profiles and auth.users. Fine at MVP size. Before the user base is large: rate-limit at the edge, or have the function read a one-row total refreshed on a schedule.
  - _L2:_ `profiles_countable_idx` cannot cover the `auth.users` conditions. Fine at MVP size.
  - _L3:_ if an admin deactivates a shared exercise, the user's records for it drop out of Home's progress and records (the join respects exercise visibility). Same family as the Phase 5 "inactive shared exercises" item. Deactivation is rare and admin-only; revisit when there is an admin screen.
  - _L4:_ window ties on `(session_date, started_at)` are practically impossible (one draft per user, `started_at = now()`); add `s.id` as a final tiebreaker in a future migration.

## Phase 8 — progress reports (2026-12-15)

- **`records_between(from, to)` is SECURITY INVOKER, signed-in only** (`revoke … from public, anon; grant … to authenticated`), `search_path = ''`, schema-qualified. RLS applies and the function also filters on `auth.uid()` and `status = 'completed'` BEFORE the window functions, so a draft or cancelled workout can never become a "previous" or "best before" value. It touches no email or profile column. Caps: range clamped to 400 days, 1000 rows; null/reversed/infinite dates return nothing. Checked live with two users (other users' rows never returned, logged-out refused).
- **`?month=` is validated** (anchored `YYYY-MM` pattern, 2020 ≤ month ≤ current) before it reaches any query; a failed query shows an explicit error instead of a report built from nothing.
- **Independent read-only review: nothing exploitable.** Applied: report queries now also filter on the caller's own user id (so a future friends/feed policy cannot leak other people's workouts into my report); the shared row mapper is typed from both functions so the compiler flags any divergence. Accepted: the window scans the caller's whole completed history on each call (cost bounded by their own rows and the 20 sessions/day, 60 records/session limits; precompute at save time if it ever gets slow); a `p_from` within 400 days of the maximum date raises "date out of range", which the page shows as a load error.

## Phase 9 — friends and social (2026-12-15)

**Design:** nobody writes `friendships` directly; every cross-user read goes through a definer function that checks the OWNER's privacy setting; `workout_sessions` and `exercise_records` stay owner-only; the three helpers (`are_friends`, `can_view`, `relation_to`) cannot be called from the app; all 12 callable functions refuse logged-out visitors. Verified with 74 live checks using throwaway users and a read-only review of the SQL and the server actions. **Result of the review: no way found to read another person's weights, emails or private fields.**

**Found and fixed (migration 17):**

- **Search missed capital letters** (real bug): usernames keep the capitals typed, but the search compared lower-case text with the stored case, so "joh" never found "JohnDoe". Fixed; my earlier tests used only lower-case usernames.
- **Friend cap** only counted the person pressing the button, so a 199-friend person could be pushed over 200 by others accepting. Now both people are checked, with locks taken in sorted order.
- **"Ask back" race:** if the other person declined at the same instant, the screen could say "You're now friends". Now it checks the row was really updated.
- **Gym name and city** of a still-pending (unverified) gym could appear on a friend profile; now only verified gyms are shown.
- **Discovery functions** (`search_members`, `gym_mates`, `member_profile`) now also refuse a caller who has not finished onboarding or is suspended (before, only the writing functions checked).

**Accepted for now (stated openly):**

1. **Directory scraping:** any signed-in member can search 3-letter username starts (10 results each) and read WRepCheck IDs, so the WRepCheck ID is a convenience, NOT a secret. Accounts require a confirmed email. Add a rate limit if abuse appears.
2. **Re-sending a declined request** is possible without delay (a decline deletes the row; only 30 unanswered requests are allowed at a time). There is no block or report feature yet. A decline cooldown or block list is the natural next step.
3. **Sharing weights AND charts reveals training dates** for that exercise even when "who sees that I trained" is Only me (a chart needs dates). The privacy screen says so.
4. **The weekly goal number appears on the weekly ranking** for friends who share their activity, even if their profile details are private (it is what makes the percentage understandable). The privacy screen says so.
5. **`public` means every signed-in member**, including not-yet-onboarded accounts that can call the compare functions with a user id; nothing beyond the owner's stated setting is exposed.

## Phase 10 — PWA and offline weights (2026-12-15)

Independent read-only review: **nothing exploitable.** Queue tampering can only make the person's OWN account save its own weights (the replay goes through the same server action, Zod validation, RLS and `save_exercise_record`); another account's entries are never sent or shown; stored text is rendered as plain text; the service worker only stores public static files and the offline page.

**Fixed after the review:** (1) an online save or an exact "Correct" now removes older weights still waiting for that exercise, so a late replay cannot undo what the person chose; (2) the cache trim could evict the offline page, so the precached files are now never trimmed; (3) responses that are not a plain 200 (partial, redirected) and URLs with a query string are no longer cached; (4) stored error text is bounded to 200 characters; (5) the login-check exclusions in `src/proxy.ts` are anchored (`sw\.js$`, `offline\.html$`, `exercises/….svg$`; my first anchoring was too narrow and would have sent illustrations to login, caught by a check before release); (6) a worker left over from an earlier production run is removed in development.

**Accepted for now:** the queue and typed-weight drafts stay on the phone after logout (deleting them would lose weights; they are only ever sent by the same account and are readable only with device access); when the login has expired, queued weights wait quietly until the next sign-in (the 20-second retry keeps asking the server, which is cheap); two tabs can overwrite each other's queue changes (harmless because the save is idempotent); abandoned typed-weight drafts are tiny and never pruned.

**For the Phase 11 audit:** no Content-Security-Policy or other security headers are set anywhere yet (pre-existing, matters more now that a worker exists); consider `X-Content-Type-Options`, `Referrer-Policy` and a CSP.

## Phase 11 — audit (2026-12-15)

**Method:** a repeatable live-database audit (`npm run audit:db`, 98 checks), an independent read-only backend review, an independent test-coverage review, and browser tests on a production build.

**Fixed:** gym `created_by` was readable by every member (it identified who created a gym, and with it a real user id to probe); session cookies are now HttpOnly (they were readable by page scripts); suspended/closed accounts can no longer use the app or log in; the sign-up password step could be re-used by a finished account (account takeover with a borrowed session) and burned the password on a username race; no security headers existed (now CSP, nosniff, frame denial, referrer, permissions, HSTS); `create_split` had unbounded loops; people search could not use an index; gym text columns had no length limits; `profiles.avatar_path` accepted any string under the user's folder.

**Open items after Phase 11** (none lets one user read or change another user's private records):

1. **Avatar uploads (medium):** Storage still accepts any file name under the user's own folder and any number of files (2 MB each, image types only), and trusts the request's content type. A first attempt to enforce `<uuid>.(webp|jpg|png)` plus a 10-file cap in the Storage policy broke all uploads and was rolled back (migration 19). Needs a scratch Supabase project to test safely, or uploads moved behind a server route. Marked KNOWN-OPEN in the audit.
2. **Email-code and login abuse (medium):** no CAPTCHA or per-IP/per-user throttle beyond Supabase's built-in limits. Enable Supabase CAPTCHA (Turnstile) before launch. `is_username_available` can be used to enumerate usernames (accepted by design, same fix).
3. **Suspension is enforced in the app, not in the database (low):** the app signs a suspended account out, but a suspended person who calls the Supabase API directly with a still-valid token can still reach the friend functions until it expires. Fix when an admin tool exists: also ban the auth user and add an `account_status = 'active'` check to the remaining friend functions.
4. **Test accounts are not hidden from discovery (low):** `is_test_account` only excludes them from the member count. The two dev tester accounts are visible in search until they are deleted (do this before launch).
5. **Session title (low):** a user who calls the API directly can set a free-text title on a workout without a routine day; friends see it in their feed. React escapes it (no script risk), but it is a spam/phishing text channel. Fix: force the title to a fixed value when no day is given.
6. **Leaderboard can be gamed (low, by design):** it counts finished workouts, not distinct days, and the weekly goal is self-set. Switch to distinct days if the ranking should mean something.
7. **Account deletion is built (migration 20); data export is not.** Export is a convenience under some privacy laws, not a safety item (see LAUNCH_CHECKLIST section 2).
8. **Pre-hijack of an unconfirmed email (low):** someone could register an address they do not own with a password of their choice; if the real owner later confirms but abandons sign-up before the password step, the attacker's password works. Fix: disable password sign-up on the Auth side (code-only creation) or require the password step before any session is usable.
9. **Others:** gym free text such as `description` is insertable by users and shown after a gym is verified (limit added, grant not removed); `create_split` bound added but session/record lifetime counts are uncapped; the dev bypass still ships its (inactive) panel code in the production bundle until it is deleted; `listUsers({perPage:200})` in the dev bypass stops finding testers past 200 users; weight limit 2000 applies in both units; offline replay maps a login redirect to "waiting" (the user is sent to the login page and the weights wait; not yet tested end to end).
10. **Not checkable from code (check in the Supabase dashboard before launch):** confirm-email on, OTP expiry, rate limits, CAPTCHA, "secure password change", and default function privileges.

## Forgot password and account deletion (2026-12-15)

- **Forgot password:** code-based. The "send code" step answers identically for unknown addresses (no account guessing) and still relies on Supabase's email rate limits; CAPTCHA remains an open item. The new-password step requires a session created by an emailed code in the last 15 minutes (read from the token's `amr` entry) — verified live: a password session has `amr: password`, a code session `amr: otp` — and signs out other devices (`signOut({ scope: "others" })`).
- **Account deletion:** `delete_my_account()` is `SECURITY DEFINER`, `search_path = ''`, takes no argument (it deletes `auth.uid()` only), executable by signed-in members, not by `anon`. The page asks for the current password again and the word DELETE, so an unlocked phone is not enough. Avatar files are removed through the Storage API first; if that fails nothing is deleted. Deletion cascades to every table that holds member data (checked live).
- **Known limits:** deleting an account does not remove copies in Supabase's own backups (none exist yet) or in Vercel/Supabase logs; a deleted account's username becomes free to register again immediately.

## Dev login removed (2026-12-15)

The test-phase dev login (`src/features/dev-bypass/`, `src/lib/supabase/admin.ts`, the `DEV-BYPASS` hooks on /login and /register, `DEV_BYPASS_LOGIN`) is deleted. The app itself no longer contains any code that uses the Supabase secret key; only the local test tools (`tools/audit`, `tests/e2e`) read it from `.env.local`. The two `@wreptrack.test` Dev tester accounts still exist in the shared database until the owner approves deleting them.
