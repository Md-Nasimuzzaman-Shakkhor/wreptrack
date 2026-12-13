# WRepTrack — Test Plan

## Layers

| layer       | tool                                                                    | what                                                                                                                                                                                 |
| ----------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Static      | `tsc --noEmit`, ESLint, Prettier                                        | every change                                                                                                                                                                         |
| Unit        | Vitest                                                                  | `lib/weights.ts` (kg↔lb, deltas, assisted inversion, decimals), consistency formula, date/week boundaries, month calendar builder, report aggregation, Zod schemas                   |
| Component   | Vitest + React Testing Library                                          | weight input (decimal keypad, validation), delta chip, community badge (loading / value / hidden-on-error), calendar, motivation line                                                |
| Database    | SQL tests run against local/dev Supabase (pgTAP via `supabase test db`) | RLS: user A cannot read/modify B's rows; friend visibility per privacy level; unique (session, exercise); one open draft; generated weight_kg; `verified_member_count()` eligibility |
| End-to-end  | Playwright (Chromium + mobile WebKit/Chromium emulation)                | register→OTP (test number)→onboarding→log workout→complete→home calendar/progress update; friend request flow; privacy toggle hides data                                             |
| Visual      | Built-in browser + Playwright screenshots                               | 360, 375, 390, 430, 768, 1440 px for every main page; header/counter no-overlap check                                                                                                |
| Performance | Lighthouse (mobile)                                                     | perf ≥ 90, a11y ≥ 95, no CLS from counter                                                                                                                                            |

## Community counter cases (`/community-count-test`)

1. Verified + onboarded + active + not test → counted.
2. Unverified phone → not counted.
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

## Definition of done for a page

Types + lint clean · tests for its logic · screenshots at all 6 widths reviewed · empty/loading/error states present ·
keyboard + screen-reader labels checked · docs updated.
