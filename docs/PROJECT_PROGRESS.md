# Project Progress

| Phase | Name                                        | Status                                                                                        |
| ----- | ------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 0     | Planning & documentation                    | ✅ Done 2026-12-14                                                                            |
| 1     | Foundation & visual design                  | ✅ Done 2026-12-14 — awaiting owner review                                                    |
| 2     | Authentication & onboarding                 | 🟢 Done (email sign-in since 2026-12-14); real email-code sign-up to be verified by the owner |
| 3     | Gym & workout management                    | 🟢 Done 2026-12-14 — awaiting owner review                                                    |
| 4     | Exercise library (72 illustrated exercises) | 🟢 Done 2026-12-14                                                                            |
| 5     | Workout logging                             | 🟢 Done 2026-12-14 — awaiting owner review                                                    |
| 6     | Exercise progression                        | 🟢 Done 2026-12-14 — awaiting owner review                                                    |
| 7     | Home & member counter                       | 🟢 Done 2026-12-14 — awaiting owner review                                                    |
| 8     | Progress reports                            | 🟢 Done 2026-12-15 — awaiting owner review                                                    |
| 9     | Friends & social                            | 🟢 Done 2026-12-15 — awaiting owner review                                                    |
| 10    | Mobile & PWA                                | 🟢 Done 2026-12-15 — awaiting owner review                                                    |
| 11    | Security & testing audit                    | 🟢 Done 2026-12-15 — awaiting owner review                                                    |
| 12    | Deployment                                  | 🟡 Live for friend testing; public launch blocked — see docs/LAUNCH_CHECKLIST.md              |

## Phase 1 — Foundation & visual design (2026-12-14)

**Built**

- Next.js 16.5 + React 19 + TypeScript strict + Tailwind 4 + shadcn/ui (restyled), Prettier, Vitest + RTL, Playwright config.
- Design tokens (six-colour monochrome palette, fonts via `next/font`, steel grain, cut-corner / bracket utilities) in `src/app/globals.css`.
- Brand: WR barbell monogram (+ compact variant), WREPTRACK wordmark, Signature7 Tech lockup/mark, favicon, Apple icon, PWA icons (incl. maskable), `manifest.ts`, centralised motivation copy (`src/content/motivation.ts`).
- Landing page (hero + phone preview, 5-step loop, features, philosophy, privacy, CTA, footer with Signature7 Tech).
- Shared authenticated shell `(app)/layout.tsx`: one `AppHeader` with the community-count slot, desktop sidebar, mobile bottom nav.
- Section shells: Home, Workout, Progress, Friends, Profile (honest empty states, page-specific motivation lines); Login/Register shells (no forms yet).
- `.claude/`: 4 read-only subagents, 6 skills, Prettier-on-edit hook, dev-server launch config.

**Verified**

- `tsc`, ESLint, 7 unit/component tests, production build: all pass.
- Browser check: no horizontal overflow on 8 routes × 360/375/390/430/768/1440 px (40 combinations). Header items do not overlap at 360 px (logo ends 159 px, counter starts 182 px).
- Not run: Playwright e2e (needs a Chromium download; spec written in `tests/e2e/layout.spec.ts`), Lighthouse.

**Known limitations / honest notes**

- Community badge shows a loading skeleton only. Real count arrives in Phase 7 (needs Supabase). No number is faked.
- Notification bell and avatar are placeholders until Phase 2/9; bell does nothing yet.
- No auth gating: `(app)` pages are publicly reachable until Phase 2.
- Landing page copy promises the 72-exercise library, friends, and DB-enforced privacy; these ship in Phases 4, 9 and 2/3 and the page should be re-checked at release.
- The phone preview on the landing page is a labelled illustration ("APP PREVIEW"), not live data.
- The Lat Pulldown art is a style preview; the full generated illustration set is Phase 4.
- Next.js 16 changes conventions (Cache Components, `proxy` instead of `middleware`); `AGENTS.md` tells agents to read `node_modules/next/dist/docs/` first.

**How to verify:** `npm run dev`, open http://localhost:3000, resize to phone width; visit `/home`, `/workout`, `/progress`, `/friends`, `/profile`; `npm run typecheck && npm run lint && npm test && npm run build`.

**Next:** Phase 2 needs a Supabase project (URL + publishable key in `.env.local`) and decisions on SMS provider, default country code and privacy defaults.

## Phase 2 — Authentication & onboarding (2026-12-14)

**Built (code complete, builds, unit-tested)**

- `supabase/migrations/20261214000001_core_accounts.sql`: enums, `profiles` (RLS, column-level grants, admin-only columns), `gyms`, `gym_memberships`, `is_username_available()`, `complete_onboarding()`, `avatars` storage bucket + policies.
- Supabase clients, `proxy.ts` (session refresh, redirects), `AuthGate`, session helpers.
- Register (details) → SMS code → password → onboarding (gym, photo, weekly goal + unit, privacy) → Home. Login, logout, real Profile page, avatar in header.
- 35 unit tests (phone normalising, username/password rules, image magic bytes, onboarding schemas) pass; lint, type-check, production build pass.

**Not yet verified (needs the owner's Supabase project)**

- The migration has not been applied; no real sign-up, SMS/OTP, RLS or upload test has run.
- Steps in `docs/SUPABASE_SETUP.md`. After `db push`: generate types, run the end-to-end test with a Supabase test phone number, then the DB/security review agent.

**Deviations from the spec**: workout split choice moved to Phase 3 (needs workout tables). Username login deferred.

**Update (live database)**: project `wreptrack` (ref `pzgjicuorrljpyvewqml`, Tokyo) linked; migration `20261214000001_core_accounts.sql` applied; typed DB code generated into `src/lib/supabase/database.types.ts` and wired into the server client.
Verified on the live DB (read-only queries): RLS enabled on `profiles`, `gyms`, `gym_memberships`; 11 policies present; `anon` has no table privileges in `public`; `authenticated` can UPDATE only the 11 intended profile columns (admin-only columns, `onboarding_completed_at`, `wrepcheck_id`, `id` are not updatable); all definer functions have `search_path=''`; `handle_new_user` is not executable by clients.
**Blocked:** Phone provider is OFF in Supabase Auth, so no sign-up/OTP test has run. Owner must enable it and add a test number (see `docs/SUPABASE_SETUP.md` §4).

**Update (Phase 2 verified, 2026-12-14)**: tested end to end in the browser with the temporary dev login: login → gym (request + join) → photo upload → goal/unit → privacy → Home → Profile → logout → login again. Data checked in the live DB (profile values, membership, stored avatar, test-account flag). No sideways scroll at 360/375/390/430/768/1440; header gap 18px at 360.
Bugs found and fixed during the test: policy loop between gyms and gym_memberships (migration 3), `upsert` rewriting `user_id` (code), `service_role` had no table grants (migration 2), Supabase `Date.now()` vs Next prerender (`await io()` in the server client), case-sensitive username check (migration 4), no logout during onboarding (added).
Security review (subagent) findings handled in migration 4 + code; open items are in docs/SECURITY_NOTES.md → "Open items after Phase 2".
**Still not tested:** real SMS code sign-up (Phone provider is off; needs an SMS provider). The dev login stands in for it. Playwright e2e and Lighthouse have not been run.

**Update (switch to email sign-in, 2026-12-14)**: phone replaced by email + code + password everywhere (migration 6, schemas, actions, forms, profile, privacy step, dev login, docs). 49 tests pass. Real email delivery still needs the Supabase email templates to include `{{ .Token }}` (docs/SUPABASE_SETUP.md §4).
**Blocked for real email codes:** the free-plan default mailer sends links, not codes, and only reaches team addresses. Needs custom SMTP (docs/SUPABASE_SETUP.md §4); templates are ready in `ops/supabase-auth/`. Until then the dev login is the way in.

## Phase 3 — Gym & workout management (2026-12-14)

**Built:** gym directory (`/gyms`, `/gyms/[gymId]`: search, details, status, member count, join/switch, request a new gym, linked from Profile); routines (`/workout/routines`): 8 ready-made templates + custom routine, activate, rename, delete; routine editor (`/workout/routines/[id]`): 12 day presets or a custom day, reorder, rename, delete; day page (`/workout/days/[id]`): exercises with reorder/remove, rename/delete day; exercise picker (`.../add`): search (name + aliases) and muscle filter; Workout page now shows today's workout choices from the active routine.
**Database:** migration 7 (applied). 72 shared exercises seeded; 4 new tables with owner-only RLS; limits; 5 invoker functions + `gym_member_count`.
**Checks:** types + lint clean; unit tests added (catalogue, templates, validation); 32-check two-user security test passed; browser flows tested; 8 pages × 6 widths checked.
**Also fixed:** nav read the URL outside a loading boundary (broke pages with an id in the URL); login↔home redirect loop on a dead session; Bengali/combining characters in names and searches.
**Not in this phase (by design):** illustrations and descriptions (Phase 4), custom exercises (Phase 4), logging weights (Phase 5), gym admin screen, gym logo upload.
**Known limits:** exercise search matches name substrings or an exact alias; ranking and fuzzy matching come in Phase 4. Real email-code sign-up still needs custom SMTP.

## Phase 4 — Exercise library (2026-12-14)

**Built:** 72 original illustrations (`public/exercises/`, generator in `tools/exercise-art/`); descriptions for all 72 (migration 9); `/exercises` library (search by name or alias, muscle filter, equipment filter, lazy-loaded art grid); `/exercises/[slug]` detail (large art, muscle/equipment, description, the weight rule in plain words, assisted-exercise ▼ note, honest "no history yet" panel); `/exercises/new` custom exercises (private, edit name/note, two-step delete, max 30); picker and day pages now show the art and link to details; "Exercise library" link on the Workout page.
**Checks:** types, lint, build clean; 71 unit tests (incl. all 72 SVGs); 28-check two-user security test; 84-combination real-browser layout check; browser flows (filters, alias search, validation, duplicate name, create, add to a day, delete with confirm and cascade).
**Bugs found and fixed:** form lost the muscle/equipment choice after an error; picker's "create your own" was a 17 px text link (now a 48 px button); the earlier Phase 3 width check had measured loading skeletons (re-done properly).
**Not in this phase (by design):** "recently used" (needs saved weights, Phase 5), history/graph on the detail page (Phase 6), photo upload for custom exercises.
**Known limits:** illustrations are stylised, not anatomical; some poses are simplified (e.g. leg press, decline press); search matches name substrings or an exact lowercase alias; the library shows all results on one page (72 + up to 30 custom).

## Phase 5 — Workout logging (2026-12-14)

**Built:** migrations 11–13 (sessions and records with RLS, guard triggers, `save_exercise_record`, `previous_record`); Start/Resume workout from a day; the session screen (progress, exercise cards, Add another exercise, Complete, Discard); the logging screen (big decimal weight box, KG/LB, previous highest, difference with ▲ ▼ =, keep-best message, correct and remove with confirmation); resume card on Workout; ad-hoc "Log in this workout" from the library; the exercise page now shows the real last completed weight.
**Checks:** 84 unit tests; two-user live tests (59 + 9 + 14 checks, including real parallel races and account deletion); real-browser flow; 42-check layout test; independent read-only security review; build, lint and type-check clean.
**Bugs found and fixed:** deleting a day was blocked by the session guard; negative weights were refused only by a later check; the unit shown could differ from the unit submitted after a save (radios replaced by toggle buttons); the box now always shows the stored weight after a save; account deletion failed for users with a logged custom exercise (RESTRICT key); complete-vs-remove race; header logo tap area was 29px.
**Not in this phase (by design):** progress chart (Phase 6), calendar and consistency (Phase 7), history view (Phase 8), friends' access to sessions (Phase 9), offline drafts (Phase 10). **"Recently used exercises" is deferred to Phase 6.**
**Known limits:** see "Accepted for now" in DECISIONS.md (client-chosen session date, no correction audit trail, free titles without a day, inactive shared exercises). Playwright e2e suite and Lighthouse still not run.

## Phase 6 — Exercise progression (2026-12-14)

**Built:** the exercise page now has "Your progress": four stat cards (Latest, Personal best, Previous, Change), range buttons (7D, 30D, 3M, 6M, ALL), a Recharts line chart (titanium line, dashed steel grid, platinum diamond on the personal best, ringed latest point, value labels) and a "History" list (newest first, ten at a time, each row links to that workout, "◆ Record" on workouts that beat everything before them, ▲ ▼ = against the workout before). "Recently used" rows in the library and in the day picker (only on the plain list, never during a search or filter). A "See your progress chart" link on the logging screen. No database change: it only reads completed workouts through the existing owner-only rules.
**Checks:** 118 unit/interface tests (34 new: ranges, calendar months, best/previous/change, records, assisted, mixed units, chart data, panel filtering and paging); live checks that the history query is private and ignores drafts and discarded workouts; real-browser check with real data on 13/14/15 Dec (removed afterwards); 36-check layout test (6 pages × 6 widths); production audit 0 vulnerabilities; build, lint, type-check clean.
**Bugs found and fixed:** labels overlapped when two workouts share a date (now only the best and latest are labelled); two test expectations of mine were wrong (the code was right).
**Not in this phase (by design):** home calendar and consistency (Phase 7), monthly reports (Phase 8), friends' comparison (Phase 9). The chart draws the latest 1,000 workouts per exercise (stated on screen when it applies).
**Known limits:** only same-day-or-later dates can be tested end to end (the database accepts a workout date within a day of today), so the 7-day to 6-month cut-offs are proven by unit and interface tests with fixed dates, not with live backdated data. Playwright e2e suite and Lighthouse still not run.

## Phase 7 — Home dashboard and the real member counter (2026-12-14)

**Built:**

- **Member counter (shared header, real data):** `verified_member_count()` (migration 14) feeds the badge in the ONE shared header, so it shows identically on Home, Workout, Progress, Friends, Profile and exercise detail. The server fetches it with a cookie-less client at most once per 5 minutes for everyone. While loading, a skeleton; if the call fails, the badge is hidden (never a made-up number or a fake 0).
- **Home:** profile card (avatar, name, @username, gym), one big "Start today's workout" / "Resume workout" button, This week (completed / weekly target + consistency %), This month (completed workouts), a navigable month calendar (12 months back; tap a day to see its workouts and open them), recent workouts, latest progression (last workout compared with the one before) and recent personal records (last 30 days). On wide screens the calendar sits left and the lists right.
- `recent_progress(days)` (migration 14): the signed-in user's own recent records with the previous weight and the best weight before each.

**Checks:** 147 unit/interface tests (29 new: dates, weeks, months, consistency, progress/records, calendar behaviour, count parsing). 24 live-database checks of the counting rules with throwaway accounts (all removed). Production-mode check: 10 page loads made 1 database query. 36-check layout test (6 pages × 6 widths): no overflow, badge present and clear of the logo on every page, every control ≥ 44px. Build, lint, type-check, audit (0 vulnerabilities) clean.

**Known limits:** there is no "rest day" concept (the spec forbids a fixed weekly schedule), so a day is either "workout completed" or blank. The calendar reaches 12 months back; older history arrives with the Phase 8 reports. "Today" and the week boundary come from the phone's date (the server's UTC date is used only for the first paint). Weeks run Monday to Sunday. Playwright e2e suite and Lighthouse still not run.

## Phase 8 — Progress reports (2026-12-15)

**Built (the Progress page, `/progress`):** a monthly report you can step through month by month (`?month=YYYY-MM`; invalid, future or pre-2020 values fall back to the current month).

- **Summary cards:** completed workouts (with "▲ 2 more than November" style comparison), training days, consistency (average of the FINISHED weeks only) and the workout done most often.
- **Week by week:** Monday–Sunday weeks against your weekly target, with a bar and a ✓ when the target was met. The week in progress is shown but never averaged.
- **Exercise progress:** for each exercise done this month, its last weight against its last weight BEFORE the month, labelled Improved / Unchanged / Reduced / First time with ▲ ▼ = symbols, plus totals. Assisted exercises are inverted (less assistance = improved). Lower weights are never hidden.
- **Personal records:** every new best of the month (strictly beats all earlier workouts; first time is a baseline, not a record).
- **Session history:** that month's completed workouts, each opening its workout. Every exercise links to its Phase 6 chart.
- Migration 15 adds `records_between(from, to)`, a read-only invoker function (same shape as `recent_progress`) so a report needs one small query, not the whole history.

**Checks:** 167 unit/interface tests (20 new for report logic: month parameter, weeks, averages, most-frequent, exercise status incl. assisted and kg/lb, comparison). 18 live-database checks with two throwaway users (all deleted): previous/best-before values, assisted = lowest, drafts/cancelled/other users never appear, range edge cases, logged-out refused. Layout: 4 URLs × 6 widths in a real browser (Edge): no sideways scroll, no console errors, every control ≥ 44px. Two layout bugs found and fixed (a long workout name and the consistency note were cut off; the desktop sidebar logo link was 34px tall). Independent read-only security review: nothing exploitable; both low suggestions applied.

**Known limits:** the week/month boundaries use the server's UTC date, so around midnight the "current" week or month can differ from the phone's date for a few hours (Bangladesh is UTC+6). The old months cannot be tested live with real history because the database only accepts workouts dated within a day of today, so older-month behaviour is covered by tests with fixed dates. No "rest day" concept (spec forbids a fixed schedule). There is no chart of the monthly totals over many months (per-exercise graphs live on each exercise page). Playwright e2e suite and Lighthouse still not run.

## Phase 9 — Friends and social (2026-12-15)

**Built (all privacy rules enforced in the database, not in the screens):**

- **Friends page (`/friends`):** find people by the start of a username (3+ letters) or an exact WRepCheck ID; send, accept, decline, cancel and remove; incoming and outgoing requests; your friends; **this week's consistency** (workouts finished compared with each person's OWN weekly goal, max 100 %, never ranked by weight); **friends' activity** ("NAME — WORKOUT — completed today", no weights); and "people at your gym" (only members who opted in).
- **Friend profile (`/friends/[id]`):** name, WRepCheck ID, your connection, and ONLY what that person allows: gym / weekly goal / join date, 30-day workout count and last workout, and whether lifts can be compared.
- **Compare lifts (`/friends/[id]/compare`):** pick an exercise you BOTH have logged; best, latest and number of workouts for each of you, who is ahead (▲ ▼ = with words; assisted exercises count LESS assistance as ahead), and, if they share charts, a two-line chart (you solid, them dashed). Custom exercises are never shared.
- **Privacy & sharing (`/profile/privacy`):** the five settings promised at onboarding (profile details, that I trained, weights, charts: Only me / My friends / Everyone; and gym discoverability). Changes apply immediately.
- **Database (migration 16):** `friendships` table nobody can write directly; 12 definer functions (3 for changing friendships, 9 for reading) and 3 internal helpers that the app cannot call. `workout_sessions` and `exercise_records` stay owner-only: friends see summaries only through the functions.

**Checks:** 186 unit/interface tests (19 new: ranking and ties, consistency cap, feed day wording, assisted/lb comparison, chart data merge, search sanitising, safe redirects, privacy schema). **74 live-database checks** with up to 40 throwaway users (all deleted afterwards): search rules and wildcard text, every request path incl. auto-accept, limits (30 waiting, 200 friends), wrong person answering, direct table writes refused, stranger/friend/self views under every visibility level, feed and leaderboard exclusions (drafts, cancelled, private activity), compare/history gating, custom exercises never shared, privacy changes applying at once, logged-out refusal of all 12 functions, helpers not callable, no email anywhere, account deletion removing friendships. **51 real-browser checks** (Edge, two test users, whole flow through the screens + 6 pages × 6 widths): no sideways scroll, no console errors, every control ≥ 44 px, header counter clear of the logo. Test data removed afterwards.

**Independent security review:** nothing exploitable found; it did find a real bug (search missed capital letters in usernames) and smaller gaps (friend cap counted one person only, an "ask back" race, a pending gym's name visible, discovery open to unfinished or suspended callers). All fixed in migration 17 and re-tested live (20 more checks incl. mixed-case names); the rest is listed as accepted in `docs/SECURITY_NOTES.md`.

**Known limits:** there are no notifications yet (the header bell is not wired; requests appear on the Friends page); no "block" or "report" feature; the week, "today" and "yesterday" use the server's date (can differ from the phone's for a few hours around midnight); search lets any signed-in member look up usernames (3+ letters), which is the accepted trade-off for a friend finder (see DECISIONS). Playwright e2e suite and Lighthouse still not run.

## Phase 10 — Mobile and PWA (2026-12-15)

**Built (no database change: weights go through the same server action and the same idempotent database function as an online save):**

- **Installable app:** manifest now has an `id`, two home-screen shortcuts (Start workout, My progress), `lang`; a service worker (`public/sw.js`) registered in production only; an **Install WRepTrack** button on the Profile page where the browser offers one, and a how-to for iPhone/iPad (Share → Add to Home Screen); "installed" is shown when it already runs as an app.
- **Service worker:** keeps ONLY public static files (app scripts/styles, the 72 exercise illustrations, icons) and `offline.html`. It never stores a page, an account, an answer from the server or a weight; saving (POST) is never touched. If a page cannot be reached it shows a branded offline page.
- **Offline weight saving:** with no signal, **Save** keeps the weight on the phone and shows **OFFLINE DRAFT**. When the connection returns (or the app is opened/focused, or every 20 s while waiting) it is sent through the normal save, one at a time, oldest first. The server keeps the best weight, so a replay cannot duplicate or lower anything. A weight the server refuses shows **SYNC FAILED** with Retry / Discard and is never lost silently. **SAVING** shows while sending. One status bar at the top of every signed-in page shows the state (also "Offline" with no signal).
- **Typed-but-unsaved weight** is remembered per workout and exercise, so a phone that kills the tab does not lose it; cleared after saving.
- **Shared-phone safety:** every queued weight carries the user id; an account only ever sends its own.
- Pure, tested logic in `src/features/offline/queue.ts` and `input-draft.ts`; browser parts in `sync.ts`, `sync-banner.tsx`, `src/components/pwa/*`.

**Checks:** 211 unit/interface tests (25 new: queueing and validation, damaged storage, ordering, stop-on-network-failure, refusal handling, per-user isolation, retry/discard, status words, typed-draft rules). **Real browser (Edge), 31 checks:** online save; offline save shows OFFLINE DRAFT; two offline saves for one exercise wait on the phone; database untouched while offline; reconnect empties the queue by itself; exactly one record with the best weight (57 after 50 / 55 / 57); typed weight survives a reload; a refused weight shows SYNC FAILED and Discard clears it; another account's queued weight is never sent; both bar states at 360, 375, 390, 430, 768 and 1440px with no sideways scroll, every control at least 44px and the header gap at least 39px. **Production build, 15 checks:** service worker activates and controls the page; the cache holds only public static files (no page, account or app data); illustrations still load offline; an unreachable page shows the branded offline page (52px button, no overflow); manifest, icons (192, 512, maskable), theme colour, Apple icon and viewport are right; `sw.js` is served with no-cache. Lint, type-check and the production build pass.

**Install card follow-up (same day):** after a real iPhone could not install, the Profile card now detects the browser (`src/components/pwa/browser.ts`, 5 tests) and shows the right steps: Safari (Share → Add to Home Screen, Edit Actions hint), Chrome/Firefox on iPhone (iOS 16.4+, plus Copy link), and a browser built into another app such as WhatsApp, Messenger or Instagram, which cannot install at all ("Open in Safari/Chrome" plus Copy link). Checked in a real browser with six identities (15 checks, 360px, no overflow, 48px buttons). It cannot be tried on a physical iPhone from here.

**Independent security review:** nothing exploitable; its valid findings were fixed (stale queued weights are dropped after an online save or correction, the offline page can no longer be trimmed out of the cache, stricter caching rules) and the rest accepted and listed in SECURITY_NOTES.

**Known limits:** (1) offline **opening of pages is not supported**: only saving weights is. Opening a page without signal shows the offline page. (2) Only "Save weight" is queued. Correct, Delete, Complete and Discard need a connection, on purpose: they are not safe to replay in any order. (3) The unsynced queue stays on the phone after logout so no weight is lost; it is only ever sent by the same account and is cleared once sent. (4) The service worker is production-only, so it cannot be tried with `npm run dev`. (5) Lighthouse and the Playwright suite are still not run. (6) The install prompt cannot be tested headless; the install criteria (manifest, icons, service worker, HTTPS on Vercel) are checked.

## Phase 11 — Security and testing audit (2026-12-15)

**What was done**

- **Repeatable database audit** — `npm run audit:db` (`tools/audit/db-audit.mjs`). It creates three throwaway test-flagged users (owner A, stranger B, friend C), checks the live project's structure (RLS on all 10 tables, anon has no table access, every SECURITY DEFINER function pins `search_path`, anon can run only `is_username_available` and `verified_member_count`, admin-only columns not writable) and then behaviour: B cannot read or write any of A's rows, direct writes to friendships are refused, the stranger/friend privacy matrix through the functions (private by default, share with friends, back to private), avatar storage rules, database-enforced workout rules (one record per exercise, one open draft, weight limits, keep-best). It deletes everything it made and reports leftovers (always 0). **98 checks pass, 0 fail, 2 known open** (see SECURITY_NOTES).
- **Two independent read-only reviews** (backend security; test coverage). Findings were reproduced first (a failing audit check), then fixed or written down.
- **Migration 18 + 19 (applied, owner approved each):** gym creators are no longer readable by other members (column grant leaves out `created_by`); avatar path pattern enforced on `profiles.avatar_path`; gym text length limits; two indexes for people search; `create_split` bounds its loops (30 days, 60 exercises per day); `touch_updated_at()` no longer executable by anon. **My mistake, caught by the audit:** migration 18 also tightened the avatar _upload_ policy and that broke every legitimate upload; migration 19 restored the original rule, and the stricter upload rule is now an open item (needs a scratch project to test).
- **App fixes:** session cookies are now HttpOnly (there is no browser-side Supabase client, so nothing needs to read them); a suspended or closed account is signed out and cannot log in (`/auth/unavailable`); the sign-up password step refuses finished accounts and saves the username before the password so a username race no longer burns the password; logo `aria-label` and low-contrast step numbers on the landing page fixed.
- **Security headers:** Content-Security-Policy (self only + this Supabase project for images/connections, `frame-ancestors 'none'`, no `unsafe-eval` in production), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS (production). Checked in a real browser on a production build: no violations on any main page, login/server actions/service worker/offline page all work, and the login page cannot be framed.
- **Playwright suite (19 tests, all pass)** in `tests/e2e`: auth guards, wrong password, login/logout with HttpOnly cookies; the core loop (bad value refused, save 55, lower save keeps 55, draft counts nowhere, finishing makes it count); member counter equals the database's number on every main page; layout at 360/375/390/430/768/1440 (no sideways scroll, counter never on top of the logo); friend search → request → accept with no email shown; offline save → OFFLINE DRAFT → exactly one record after reconnect. Each run makes and deletes its own test accounts.
- **Lighthouse (mobile, production build, public pages):** `/` performance 92, accessibility 91 → **100** after the two fixes above (re-measured), best practices 100, SEO 100; `/login` and `/register` 100/100/100/100. Signed-in pages were not scored (Lighthouse needs a login session).
- **Scans:** `npm audit --omit=dev` 0 vulnerabilities; no secret-shaped strings in the whole git history; the real secret key value is not anywhere in the build output; `.env*` untracked except `.env.example`.

**Known bugs / not done:** see "Open items after Phase 11" in `docs/SECURITY_NOTES.md`. Not run: a real iPhone, real poor-connection tests, Lighthouse on signed-in pages.

**How to verify:** `npm run audit:db` (needs `.env.local`), `npm run test`, `npm run test:e2e` (starts or reuses the dev server; set `E2E_BASE_URL=http://localhost:3100` to run against a production build), `npm run lint`, `npm run typecheck`.

## Phase 12 — Deployment (2026-12-15)

**Status: the site is live and working for friend testing; it is not ready for a public launch.** The full list is in `docs/LAUNCH_CHECKLIST.md`.

**Done (code):** branded error page (`src/app/error.tsx`, shows a reference number that matches the server logs), last-resort `global-error.tsx`, branded 404 (`not-found.tsx`, checked at 360px), `GET /api/health` for uptime monitors (no database), the launch checklist with deploy and rollback routine, and an honest list of unmet section-26 items.

**Verified on the live site (https://wreptrack.vercel.app):** all public pages, manifest, service worker, offline page, icons and exercise art return 200; all 7 protected routes redirect a signed-out visitor to login; CSP, HSTS, nosniff and frame denial headers are present; the login page shows no Dev tester buttons; the public member count answers (4).

**Release check findings:** (1) `DEV-BYPASS` is still in the code and 2 `@wreptrack.test` accounts remain (launch BLOCKER, waiting for the owner's go); (2) **no restorable backup exists** (Supabase reports `walg_enabled: true`, `pitr_enabled: false`, zero backups); (3) no forgot-password flow; (4) no account deletion or data export; (5) the header bell does nothing; (6) Gmail SMTP is test-only; (7) Vercel Hobby is non-commercial.

**Not done:** error monitoring beyond Vercel/Supabase logs (Sentry needs the owner's approval); custom domain; a data-export backup script (blocked by the auto-mode safety check because it copies all members' data, including emails, to the local disk — needs an explicit owner OK); Supabase dashboard settings (CAPTCHA, URL configuration, SMTP provider) that only the owner can change.

### Phase 12 follow-up — forgot password and account deletion (2026-12-15)

- **Forgot password:** `/forgot-password` (email) → `/forgot-password/code` (6-digit code) → `/reset-password` (new password). It reuses the existing code emails (no Supabase email settings changed). The answer never says whether an address has an account. The last step only works right after an emailed code (session must carry a code sign-in from the last 15 minutes: `src/features/auth/recent-otp.ts`), so a borrowed or old session cannot set a password, and it signs out every other device. "Forgot password?" link on the login page.
- **Delete account:** Profile → "Delete my account" → password + typing DELETE. The app checks the password again, removes the avatar files from Storage, then calls the new database function `delete_my_account()` (migration 20, applied with owner approval; `SECURITY DEFINER`, deletes only the caller, not callable by anonymous visitors). Everything attached cascades; a gym the member requested stays with no owner; friends are untouched. This needs no service key, so it survives removing the dev login.
- **Tests:** 228 unit tests (9 new); 4 new Playwright tests (23 total): a full forgot-password journey including "old password dead, other phone signed out" and "a normal password session is refused", and a full-life account deletion proof (workout, record, custom exercise, gym, friend, avatar file: all gone, friend and gym intact, login impossible). Database audit now 102 checks (delete function: anon refused, deletes only the caller).
- **Not built:** data export ("download my data").

### Dev login removed (2026-12-15)

Removed the temporary dev login (code, hooks, admin client, setting). 219 unit tests and 23 Playwright tests pass; the production build has no trace of it. **Still open:** delete the two Dev tester accounts from the live database (owner's go), and rotate the Supabase secret key.

**Update (2026-12-15):** the two Dev tester accounts were deleted from the live database (verified: 0 test users left, 5 real accounts, member count 4). The 2 leftover test gyms were deleted too. Open: rotate the Supabase secret key; backups; real email sender; CAPTCHA; Vercel plan.

**Update (2026-12-15):** Supabase secret key rotated (old `default` deleted, new `local_tools` in `.env.local`, tests pass). Open before a public launch: backups, real email sender, CAPTCHA, Vercel plan. Ready for friend testing.
