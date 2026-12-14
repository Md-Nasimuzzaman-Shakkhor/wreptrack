# WRepTrack — Architecture

## 1. Overview (plain language)

```
 Phone / desktop browser (PWA)
        │  HTML from Server Components, small client islands for inputs/charts
        ▼
 Next.js 16 on Vercel ── Server Components read data · Server Actions write data · route handlers for export
        │  Supabase JS client, carrying the user's login cookie
        ▼
 Supabase ── Auth (email code + password) · Postgres with Row Level Security · Storage (avatars, gym logos)
```

The browser never talks to the database with special powers. Every query runs _as the logged-in user_, and
Postgres Row Level Security (RLS) decides row by row what that user may see or change. So even a hand-crafted
request cannot read someone else's private lifts — the database itself refuses.

## 2. Versions (checked 2026-12-14)

next 16.5 · tailwindcss 4.3 · @supabase/supabase-js 2.120 · @supabase/ssr 0.12 · recharts 3.11 · motion 15 · Node 24.
Exact versions are pinned in `package.json` at scaffold time.

## 3. Folder structure

```
src/
  app/
    (marketing)/page.tsx                 landing
    (auth)/login, register, register/verify
    onboarding/[step]/                   gym · photo · split · goal · privacy
    (app)/layout.tsx                     AppShell: header (+ community count), sidebar, bottom nav
    (app)/home
    (app)/workout                        today's workout picker (days of the active routine)   [Phase 3]
    (app)/workout/routines               my routines + ready-made templates + custom routine   [Phase 3]
    (app)/workout/routines/[splitId]     edit routine: rename, activate, days (reorder), delete [Phase 3]
    (app)/workout/days/[dayId]           a workout day: exercises (reorder/remove), rename/delete [Phase 3]
    (app)/workout/days/[dayId]/add       exercise picker: search + muscle filter                [Phase 3]
    (app)/workout/session/[sessionId]    a workout: exercise cards, complete / discard (draft) or review (finished) [Phase 5]
    (app)/workout/session/[sessionId]/[slug]  log the highest weight: previous, difference, correct/remove [Phase 5]
    (app)/exercises                      illustrated library: search, muscle + equipment filters [Phase 4]
    (app)/exercises/[slug]               detail: art, description, weight rule, progress chart + history [Phase 4 + 6]
    (app)/exercises/new                  create a private custom exercise [Phase 4]
    (app)/progress                       monthly report, month chosen with ?month=YYYY-MM [Phase 8]
    (a finished workout opens at (app)/workout/session/[id]; each exercise links to its chart at (app)/exercises/[slug])
    (app)/friends                        search, requests, friends, weekly consistency, activity feed, gym mates [Phase 9]
    (app)/friends/[id]                   a friend's profile (id = user id), only what their privacy allows [Phase 9]
    (app)/friends/[id]/compare           your lifts against a friend's, ?exercise=slug [Phase 9]
    (app)/profile, profile/privacy       who sees what (5 settings) [Phase 9]
    (app)/gyms, gyms/[gymId]             gym directory: search, details, member count, switch gym [Phase 3]
    api/export/route.ts                  personal data export (JSON)
    manifest.ts, icon.tsx, apple-icon.tsx
  components/
    ui/          shadcn primitives (restyled to the design system)
    brand/       Wordmark, Monogram, SignatureTechLockup, MotivationLine
    app-shell/   AppHeader, CommunityCountBadge, Sidebar, BottomNav
  features/      auth, onboarding, gyms, splits, exercises, sessions, progress, reports, home, community, friends, profile
                 each: actions.ts (server actions), queries.ts (server reads), schemas.ts (zod), components/
  lib/
    supabase/    server.ts, client.ts, middleware (proxy) helpers, database.types.ts (generated)
    weights.ts   unit conversion, difference, direction (assisted inversion)  ← heavily unit-tested
    consistency.ts, dates.ts
  content/
    motivation.ts                        centralised motivational lines
    exercises/catalog.ts                 72 seed exercises (source of seed SQL + illustration generator)
public/exercises/<group>/<slug>.svg      generated illustrations
supabase/
  migrations/*.sql, seed.sql
tests/  e2e (Playwright), unit next to source (*.test.ts)
scripts/generate-illustrations.ts
.claude/ agents/, skills/, settings.json (hooks)
```

## 4. Data flow patterns

- **Reads:** Server Components call `features/*/queries.ts` with a server Supabase client (user cookie). No client-side
  fetching waterfalls; pages stream with `loading.tsx` skeletons.
- **Writes:** Server Actions validate with Zod → call Supabase as the user → `revalidatePath`/`updateTag`.
- **Cross-user reads** (search, friend profile, feed, leaderboard, comparison): Postgres functions that apply privacy
  rules and return only allowed columns.
- **Auth session refresh:** Next.js proxy (middleware) refreshes the Supabase cookie and redirects unauthenticated
  users away from `(app)` and un-onboarded users to `/onboarding`.

## 5. Community member count

```
AppHeader (server) ─► getCommunityCount()  [cached ~300s, tag "community-count"]
                          └─ cookie-less Supabase client ─► rpc('verified_member_count') ─► bigint
   (built: components/app-shell/community-count-slot.tsx → features/community/queries.ts; `connection()` keeps it out of the build snapshot)
```

- Rendered inside a `<Suspense>` boundary so the header never waits on it; fallback = small skeleton pill.
- On error the function returns `null` and the badge renders nothing.
- Cached once for all users (it is the same number for everyone), so the DB is queried at most once per 5 minutes
  per server region, not per page view.
- Formatting: `Intl.NumberFormat` → "1,284"; ≥ 10,000 on mobile → "12.4K" to protect header width.

## 6. Workout session lifecycle

```
draft ──complete──► completed
  └──cancel──► cancelled
```

- One open draft per user (partial unique index). Opening the Workout tab resumes it.
- Saving a weight = upsert on `(session_id, exercise_id)` keeping `greatest(old, new)` unless the user explicitly
  _edits_ (edit replaces the value; "save again" in the same session keeps the max).
- Completing stamps `completed_at`, sets `session_date`, invalidates home/progress caches, and makes it visible to
  friends according to privacy.

## 7. Offline weights and the app shell (Phase 10)

- Only **"Save weight"** works offline. With no signal the weight is kept in the phone's `localStorage`
  (`wreptrack.offline-queue.v1`, max 100 entries, each tagged with the user id) and shown as **OFFLINE DRAFT**.
- `src/features/offline/queue.ts` (pure logic, tested) decides ordering, retry and failure; `sync.ts` plugs in the
  browser (storage, online/offline events, the SAME `saveWeight` server action). Replays are safe because
  `save_exercise_record` keeps the best weight. A refusal becomes **SYNC FAILED** (Retry / Discard); sending shows **SAVING**.
- One status bar (`sync-banner.tsx`) sits at the top of every signed-in page, so waiting weights go out from any page.
- A weight typed but not saved is remembered per workout and exercise (`input-draft.ts`) and cleared on save.
- `public/sw.js` caches only public static files (`/_next/static`, `/exercises/*.svg`, icons) and `/offline.html`; it never
  caches pages, API answers, account data or POSTs. Production only. `next.config.ts` serves `sw.js` and `offline.html`
  with no-cache; `src/proxy.ts` excludes them (and `.svg`) from the login check.

## 8. Exercise illustrations

Original artwork generated in-repo: a parametric faceless figure (joint angles → angular steel-plated body segments,
target muscles highlighted in Titanium) plus equipment primitives (barbell, dumbbell, bench, cable stack, machine
frames). `tools/exercise-art/generate.py` (Python, no dependencies) writes the 72 SVGs (about 3–7 KB each) to `public/exercises/`.
SVG is chosen over WebP because the art is vector: smaller, razor-sharp at every size, and themeable.
Each exercise row stores `illustration_path`, so any image can later be replaced by commissioned WebP/AVIF art.

## 9. Performance budget

- Mobile Lighthouse ≥ 90 performance on mid-range Android profile; LCP < 2.5 s on 4G.
- Fonts self-hosted via `next/font` (subset, `display: swap`); only weights actually used.
- Recharts loaded only on chart routes (dynamic import), client JS for `/workout/[id]/[exercise]` < 120 KB gz.
- Paginated history (cursor-based, 20 per page).
- Indexes on every foreign key and on `(user_id, exercise_id, session_date)` for progression queries.

## 10. Environments

|         | Local                                                              | Production                     |
| ------- | ------------------------------------------------------------------ | ------------------------------ |
| App     | `next dev`                                                         | Vercel                         |
| DB      | Supabase cloud dev project (or local `supabase start` with Docker) | Separate Supabase prod project |
| Email   | Supabase built-in mailer (team addresses only, very low limit)     | Custom SMTP (e.g. Resend)      |
| Secrets | `.env.local` (git-ignored)                                         | Vercel env vars                |
