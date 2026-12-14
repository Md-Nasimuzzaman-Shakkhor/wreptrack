# WRepTrack — Test Plan

## Layers

| layer       | tool                                                                    | what                                                                                                                                                                                 |
| ----------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Static      | `tsc --noEmit`, ESLint, Prettier                                        | every change                                                                                                                                                                         |
| Unit        | Vitest                                                                  | `lib/weights.ts` (kg↔lb, deltas, assisted inversion, decimals), consistency formula, date/week boundaries, month calendar builder, report aggregation, Zod schemas                   |
| Component   | Vitest + React Testing Library                                          | weight input (decimal keypad, validation), delta chip, community badge (loading / value / hidden-on-error), calendar, motivation line                                                |
| Database    | SQL tests run against local/dev Supabase (pgTAP via `supabase test db`) | RLS: user A cannot read/modify B's rows; friend visibility per privacy level; unique (session, exercise); one open draft; generated weight_kg; `verified_member_count()` eligibility |
| End-to-end  | Playwright (Chromium + mobile WebKit/Chromium emulation)                | register→email code→onboarding→log workout→complete→home calendar/progress update; friend request flow; privacy toggle hides data                                                    |
| Visual      | Built-in browser + Playwright screenshots                               | 360, 375, 390, 430, 768, 1440 px for every main page; header/counter no-overlap check                                                                                                |
| Performance | Lighthouse (mobile)                                                     | perf ≥ 90, a11y ≥ 95, no CLS from counter                                                                                                                                            |

## Community counter cases (`/community-count-test`)

1. Verified + onboarded + active + not test → counted.
2. Unverified email → not counted.
3. Onboarding incomplete → not counted.
4. `account_status = 'deleted'` or auth user deleted → not counted.
5. `is_test_account = true` → not counted.
6. Same user can never appear twice (PK).
7. Normal user cannot `update profiles set is_test_account = false` (permission denied).
8. Function returns only an integer; `select * from profiles` as another user returns only own row.
9. Header shows identical value on Home/Workout/Progress/Friends/Profile/exercise detail.
10. RPC failure → badge hidden, page still renders.
11. Cache: second request within 5 min doesn't hit DB (assert via mocked fetcher in unit test).

## Workout logic cases (`/workout-logic-test`)

- Previous = latest completed session before current containing the exercise; drafts and cancelled ignored.
- Saving 50 then 55 in same session → 55; saving 55 then 50 → stays 55; explicit edit to 50 → 50.
- 22.5 kg, 0.5 lb decimals; mixed units compare via weight_kg.
- Lower weight still plotted; PB = max weight_kg (min for assistance exercises).
- Date filters include boundary days correctly across time zones (session_date is local date).

## Routines & gyms (Phase 3)

Automated (Vitest): catalogue has 72 unique exercises (12 per muscle group); assisted machines are `assistance`; dumbbell = per-dumbbell, barbell/EZ/smith = total with bar; every template slug exists in the catalogue and belongs to the day's muscles; name/search/direction/uuid validation (incl. Bengali names, markup rejected).

Manual two-user security check (run once against the live project on 2026-12-14, 32 checks, all passed): user A cannot read, insert into, update, delete or re-own user B's routines/days/exercise lists (directly or via the functions); A cannot activate B's routine; signed-in users cannot write to the catalogue; logged-out visitors cannot read `exercises`/routines or call `create_split`/`gym_member_count`; 11th routine and 15th day are refused; exactly one active routine; deleting the active routine activates another. One check (B's exercise order after A's move attempt) is non-binding.
Not automated on purpose: it needs two real accounts and the secret key, and the only Supabase project is labelled production. Automate in Phase 11 against a separate test project.

Browser: create routine from template → reorder days → add/remove/reorder exercises → rename (valid + invalid) → delete with confirm (cancel + confirm) → gym directory search, details, duplicate-gym refusal; 8 pages × 360/375/390/430/768/1440 px: no sideways scroll, touch targets ≥ 44px.

## Exercise library (Phase 4)

Automated (Vitest): all 72 SVGs exist at `/public/exercises/<muscle>/<slug>.svg`, carry an `aria-label` with the exercise name, use only palette colours, contain no script/handlers/links and stay under 12 KB; every weight convention has a label and a plain-language rule; custom exercises derive their convention from the equipment; the catalogue agrees with that rule; custom-exercise validation (markup, missing muscle, bad equipment, 300-character note, non-Latin names, slug path tricks).

Manual two-user security check (live project, 2026-12-14, 28 checks, all passed): users cannot read, rename, delete or take over another user's custom exercise; nobody can write to the shared catalogue or create a shared exercise; slug, illustration path, `is_active` and owner cannot be chosen; muscle group and weight convention are locked after creation; names are unique per user (case/spacing-insensitive) but reusable across users; another user's custom exercise cannot be put in my routine; deleting my exercise also removes it from my routines; the 31st custom exercise is refused.

Real-browser layout check (Playwright driving the Edge already on the machine, no download): 14 pages x 6 widths (360/375/390/430/768/1440) = 84 combinations, each waited until fully rendered (no skeleton): no sideways scroll, no broken above-the-fold images, header counter gap >= 17 px, touch targets >= 44 px, no console errors. **Correction:** the Phase 3 "48 combinations" check used off-screen frames in which streamed content never arrived, so it measured loading skeletons. Those pages were re-measured here and pass.

## Definition of done for a page

Types + lint clean · tests for its logic · screenshots at all 6 widths reviewed · empty/loading/error states present ·
keyboard + screen-reader labels checked · docs updated.

## Workout logging (Phase 5)

Automated (Vitest, `src/features/sessions/weight.test.ts`): weight parsing (comma decimals, range, 2 decimals), kg/lb conversion, change wording (▲ ▼ =, assisted inverted), date formatting.

Two-user test against the live database (59 + 9 checks, scripts deleted after use, test passwords rotated): ownership of sessions and records (read, insert, update, delete, hand-over), one draft per user, date window, title snapshot, one record per exercise, keep-best rules (higher, assisted lower, equal), lb/kg comparison, zero and range rules, completed/cancelled immutability, no new exercises in a finished workout, corrections allowed, last-record guard, `previous_record` semantics (completed only, earlier only, newest wins, drafts ignored, other users' history invisible), custom-exercise and day-deletion behaviour, logged-out access.

Real-browser flow (Dev tester 2): start workout, save 55, lower value kept out, correct (comma decimal), lb then kg, previous + ▲ +5 kg on the next workout, remove (two-step), complete, empty-complete warning, discard (two-step), resume card, other-day notice, library "Log in this workout", exercise history panel.
Race and lifecycle tests (migration 13, live database): 12 parallel rounds of "complete" against "remove the last record" never produced an empty completed workout; three parallel first saves gave no error and exactly one record; 42.504 rounds to 42.50 (kept, not raised); account deletion with a logged custom exercise and with completed workouts leaves nothing behind; deleting a custom exercise with weights is still refused.

Layout (Edge via Playwright, 7 workout pages × 6 widths = 42 checks): no horizontal overflow, no broken images, no console errors, no skeleton left in the page, every control at least 44px (the header logo link was 29px tall and was fixed), header gap at least 14px at 360px.

## Progression (Phase 6)

Automated (`src/features/progress/`): `logic.test.ts` (range cut-offs incl. calendar months and month-end clamping, filtering, summary of the spec's own example history, declines stay visible, ties, assisted inversion, added load, mixed kg/lb, record marking, chart data, axis padding, tick picking, date format) and `components/progress-panel.test.tsx` (stats from the whole history, ranges narrow chart and list, empty range, newest-first list with records and changes, assisted wording, paging ten at a time, entered-unit display, 1,000-workout note).

Live: the history query returns only the owner's completed workouts (other users and logged-out visitors see nothing; an unfinished 200 kg draft and a discarded workout never appear). Real browser: chart, stats, records, assisted exercise, recently used (shown on the plain list, hidden during search or filter, with Add buttons in the picker). Layout: 6 pages × 6 widths, chart fits every width, every control ≥ 44px.

## Home and member counter (Phase 7)

Automated: `src/features/home/dates.test.ts` (real-date parsing, week start for every weekday and across a new year, month grid rows, month navigation, consistency formula incl. cap and zero target, workouts per week/month), `progress.test.ts` (new best only when strictly better, baseline is not a record, assisted inverted, kg/lb compare in kg, latest-progression wording incl. reduced weights), `components/home-overview.test.tsx` (week count against target, cap at 100%, real zero, month count, spoken day labels, day panel and "none recorded", month navigation limits, the phone's date beats the server's), `src/features/community/count.test.ts` (only a sound integer is accepted, a real 0 stays 0, anything else becomes "unavailable"), and the existing badge tests (loading, hidden when unavailable, formatting).

Live database (24 checks, throwaway accounts, all deleted): the count returns one integer; anon cannot read profiles; an unfinished profile, a test account, a suspended or deleted-status account, an UNCONFIRMED email and a soft-deleted auth user are each excluded; clearing a flag counts the account exactly once; `recent_progress` returns correct previous/best values (incl. assisted = lowest), never another user's rows, never drafts, and refuses logged-out callers.

Production mode: 10 page loads in a row made exactly 1 database query for the count. Layout: Home, Workout, Progress, Friends, Profile and exercise detail at 360/375/390/430/768/1440px: badge visible and clear of the logo, no sideways scroll, no console errors, every control ≥ 44px.

Not yet automated: the 5-minute refresh itself (relies on Next.js `revalidate`), and the Playwright suite.

## Progress reports (Phase 8)

Automated: `src/features/reports/logic.test.ts` (month parameter: valid, future, before 2020, malformed and hostile strings; last day of month incl. leap years; whole-week fetch range; weeks counted Monday–Sunday across month edges; future weeks left out; the running week never averaged; no average (not a fake 0) before the first full week; a finished empty week is a real 0%; zero target never divides; most-frequent workout with case/space/tie rules; exercise summaries: improved, reduced with exact difference and best kept, unchanged, first time, assisted inverted and lowest = best, kg/lb compared in kg, different exercises kept apart; month report assembly; empty month; month-to-month comparison incl. unknown previous month).

Live database (18 checks, two throwaway users, all deleted): `records_between` returns exactly the caller's completed records, newest first; previous and best-before values look back across the whole history even for a one-day range; assisted exercises use the LOWEST earlier weight; draft, cancelled and other users' workouts never appear (nor affect previous/best); reversed, null and huge ranges are safe; an empty month returns nothing; logged-out callers are refused; the other user cannot read the first user's workouts.

Browser (real Edge, Dev tester 2, 4 URLs × 6 widths incl. an invalid month, a future month and an empty month): no sideways scroll, no broken images, no "NaN/undefined" text, no console errors, every control ≥ 44px, header counter present and clear of the logo.

Not testable live: old-month behaviour with real history (the database only accepts workouts dated within one day of today). Not yet automated: Playwright e2e suite.

## Friends and social (Phase 9)

Automated: `src/features/friends/logic.test.ts` (19 tests): leaderboard ranking by consistency (never weight; cap at 100 %; shared ranks 1, 1, 3; stable tie-breaks; zero target), feed wording (today / yesterday / date; future date), comparing best weights (more, less, level, assisted inverted, kg against lb), series merge for the chart (oldest first, my unit, same-day points kept), search sanitising (wildcards and injection text), safe return paths (only our own Friends and privacy pages), privacy schema.

Live database (74 checks, throwaway users A–H plus 31 more for the limits, all deleted, plus test gym and custom exercise): search (prefix, exact WRepCheck ID, under 3 characters, `%` `_` `\` as plain text, cap of 10, hides me, unfinished and suspended accounts); requests (send, again, myself, unfinished, suspended, unknown id, auto-accept when they had asked me, already friends, wrong person answering, sender "accepting" their own, decline deletes, cancel); table safety (insert, update, delete refused; only my rows readable; other people's profiles, sessions and records unreadable; logged-out refused); `member_profile` for friend / stranger / public stranger / all-private friend / unfinished / suspended / self; feed (friends who share, not private, not strangers, not me; cancelled and draft never; no weights or ids); leaderboard (me + sharing friends; counts completed only; null week); compare / history / common exercises (both sides, assisted = lowest, private weights or charts hide the friend's side, public stranger visible, custom exercise never shared); gym mates; a privacy change applying at once; admin-only columns not editable; unfriending closes everything; all 12 functions refused when logged out; the 3 helpers not callable; 30-request and 200-friend limits; no email anywhere; deleting an account removes its friendships.

Browser (real Edge, Dev tester 1 and 2, 51 checks): add → banner and "waiting" entry; the other person sees and accepts; privacy form saves and the database holds the values; friend profile content; compare page with both bests, verdict and a two-line chart; feed text without weights; weights turned private → "hasn't shared"; 6 pages × 6 widths (360, 375, 390, 430, 768, 1440): no sideways scroll, no "NaN", controls ≥ 44 px, header gap ≥ 8 px; remove friend.

Not yet automated: Playwright e2e suite; notifications (not built).

After the security review (migration 17, 20 more live checks, throwaway users deleted): search finds mixed-case and ALL-CAPS usernames with lower- or upper-case text and lists an exact match first; discovery functions return nothing to a not-onboarded or suspended caller; a pending gym's name and city never show on a profile while a verified gym's do; ask-back, accept, decline and a simultaneous B⇄K request still end as exactly one accepted row; all 12 functions still refuse logged-out visitors. Not tested live: the 200-friend cap for the OTHER person (needs ~200 accounts); it is covered by reading the function and by the 30-request check.

## Mobile and PWA (Phase 10)

Automated: `src/features/offline/queue.test.ts` (20) and `input-draft.test.ts` (5): queueing and validation (refuses negative/too heavy/text/bad ids; allows 0; same id twice = one entry; cap of 100; storage blocked is reported), damaged or hostile stored data, oldest-first sending, stop at the first network failure, thrown errors count as network failure, refusal marks failed and carries on, failed entries are not retried by themselves, only my entries are sent, an entry another tab already sent is not sent again, Retry / Discard, the four status words.

Real browser (Edge, Dev tester 2, 31 checks, all cleaned up afterwards): see PROJECT_PROGRESS Phase 10. Production build (15 checks): service worker, cache contents (public static only), offline page, manifest, icons, head tags, `sw.js` headers.

Not automated: the real install prompt (cannot be driven headless); Lighthouse PWA/performance audit; Playwright e2e suite; testing on a real phone with a real poor connection.

## Security and testing audit (Phase 11)

- **Database audit** — `npm run audit:db` (live project, throwaway users): 98 checks (structure, outsider read/write refusal on every table, admin-only fields, database-enforced workout rules, friendships only through functions, stranger/friend privacy matrix, auth data and avatar storage, gym creator privacy, routine bounds). Exit code is not used; read the `FAIL` lines. Two checks are marked KNOWN-OPEN (avatar naming/quota).
- **Playwright e2e** — `npm run test:e2e` (19 tests, real Edge): auth guards and HttpOnly cookies; core loop with keep-best and draft-never-counts; member counter equals the database number on every main page; layout at 360/375/390/430/768/1440; friend request flow with no email shown; offline save and sync. Run against a production build with `E2E_BASE_URL=http://localhost:3100`. They share the single Supabase project and clean up their own accounts.
- **Lighthouse (mobile, production build):** `/login` and `/register` 100/100/100/100; `/` performance 92, accessibility 91 → 100 after two fixes (logo label, step-number contrast; re-measured), best practices 100, SEO 100.
- **Unit/interface tests:** 219 (Vitest).
- **Still manual / not run:** a real iPhone, real poor-network conditions, Lighthouse on signed-in pages, the coverage reviewer's remaining gaps (mocked tests for `saveWeight`/`completeWorkout`/auth actions, week-boundary tests on Bangladesh time, member-counter cache/error path).

## Forgot password and account deletion (Phase 12 follow-up)

Automated: `src/features/auth/recent-otp.test.ts` (6) and `src/features/account/schemas.test.ts` (3). Playwright `forgot-password.spec.ts`: unknown address gets the same screen; wrong code refused; short password refused; new password works, old one does not, another signed-in phone is signed out; a password session and a visitor cannot use the reset step. Playwright `account-deletion.spec.ts`: wrong password and wrong word refused; the right ones delete the account, workouts, records, custom exercise, gym membership, friendships and avatar files, keep the friend and the requested gym (owner removed), and the old login fails. `npm run audit:db`: anon cannot call `delete_my_account`; a member deletes only themselves.
Not automated: the real emailed code (the tests make codes with the admin API so no email is sent).
