# CLAUDE.md — WRepTrack project memory

WRepTrack is a mobile-first social strength-tracking web app (PWA). It is **a Signature7 Tech product**.
Slogan: **BUILT UNDER PRESSURE.** Tagline: **TRACK EVERY LIFT. OWN EVERY MILESTONE.**

The product owner is a CSE student learning professional engineering: explain important decisions in plain language.

## Core loop (never complicate it)

SELECT WORKOUT → SELECT EXERCISE → ENTER HIGHEST WEIGHT → SAVE → SEE PROGRESS.

Out of scope for the MVP: sets, reps, rest timers, AI coaching, calories, meal plans, volume maths.

## Where things are documented

| File                           | Purpose                                              |
| ------------------------------ | ---------------------------------------------------- |
| `docs/PROJECT_REQUIREMENTS.md` | Condensed product requirements + acceptance criteria |
| `docs/PROJECT_ARCHITECTURE.md` | Stack, folders, routes, data flow, caching           |
| `docs/DATABASE_SCHEMA.md`      | Tables, constraints, RLS, functions                  |
| `docs/DESIGN_SYSTEM.md`        | Colours, type, components, motion, mobile rules      |
| `docs/SECURITY_NOTES.md`       | Auth, RLS, privacy, secrets, rate limits             |
| `docs/TEST_PLAN.md`            | What is tested and how                               |
| `docs/DECISIONS.md`            | Decision log (append, never rewrite history)         |
| `docs/PROJECT_PROGRESS.md`     | Phase status — update after every phase              |

Update the relevant doc in the same change that alters a decision.

## Stack

Next.js 16 (App Router, TypeScript strict) · Tailwind CSS 4 · shadcn/ui · Lucide · Recharts · Motion ·
Supabase (Postgres, Auth with email code + password, Storage, RLS) · Vitest + React Testing Library · Playwright · ESLint + Prettier · Vercel.

## Product rules that code must respect

- **One record per exercise per session**: `unique (session_id, exercise_id)`. Saving again keeps the BEST weight (higher; for assisted exercises the LOWER assistance). "Correct" sets an exact value and may lower it.
- **Only `completed` sessions count** toward calendar, graphs, reports, counts, feed and leaderboard. Drafts never do.
- **"Previous"** = the most recent _completed_ session, before the current one, that contains the same exercise.
- Weight is stored as entered (`weight`, `unit`) plus a generated canonical `weight_kg`; comparisons use `weight_kg`.
- Weight conventions: dumbbell = ONE dumbbell; barbell = total INCLUDING bar; machine = displayed stack;
  bodyweight = ADDED load (0 allowed); assisted = ASSISTANCE weight (lower is better — invert improvement colour/sign wording).
- Exercise variants are separate exercises; never merge or compare across variants.
- Consistency = `min(completed_sessions_this_week / weekly_target, 1) × 100`. Never rank by absolute weight.
- Never fabricate data. No demo numbers in production UI. Failed fetch → hide or skeleton, never a fake `0`.
- Lower weights are always shown on graphs.

## Community member counter (mandatory)

- Lives ONLY in the shared authenticated header (`components/app-shell/app-header.tsx`), never per page.
- Value comes from `public.verified_member_count()` (SECURITY DEFINER, returns one integer).
- Counts profiles with: email confirmed (from `auth.users`), onboarding completed, `account_status = 'active'`,
  `is_test_account = false`, auth user not deleted. Counted by primary key → each account once.
- Server-side cache ≈ 5 minutes. On error the badge is hidden; never shows a guessed number.

## Security rules (non-negotiable)

- RLS enabled on every table in `public`. New table without policies = bug.
- Cross-user reads go through narrow SECURITY DEFINER functions with `set search_path = ''` and schema-qualified names.
- Email addresses live only in `auth.users` (never copied into `profiles`). Never select, return or log them to other users. Phone sign-in is OUT for now (decision 2026-12-14).
- `SUPABASE_SERVICE_ROLE_KEY` is server-only (`import 'server-only'`), never `NEXT_PUBLIC_*`, never in client bundles.
- `is_test_account`, `account_status`, gym `status` are admin-only columns (column-level grants exclude them).
- Validate every input with Zod on the server, even if validated on the client.
- Never commit `.env*` (only `.env.example`).

## Coding standards

- TypeScript strict, no `any` (use `unknown` + narrowing). Server Components by default; `"use client"` only where needed.
- Mutations via Server Actions in `src/features/<feature>/actions.ts`, returning typed `{ ok, error }` results.
- Feature-folder structure (`src/features/*`); shared UI in `src/components/ui` (shadcn) and `src/components/brand`.
- Database types generated with `supabase gen types` into `src/lib/supabase/database.types.ts` — never hand-edit.
- Migrations only via `supabase/migrations/*.sql`. Never edit an applied migration; add a new one.
- Copy: brand voice is short, uppercase headlines, original wording. Motivational lines come from `src/content/motivation.ts`.

## Design rules (summary — full detail in docs/DESIGN_SYSTEM.md)

Monochrome only: `#08090B #151719 #343A40 #929BA5 #C8CDD3 #F4F4F4`. No red/green/neon/purple, no heavy glassmorphism,
small radii (2–6px), angular cut corners, steel hairlines. Fonts: Anton (hero), Bebas Neue (section), Teko (numbers), Inter (UI).
Improvement/decline is shown with ▲ ▼ symbols, weight and text — not colour.

## Mobile rules

Design at 360px first. Touch targets ≥ 44px (primary actions 48–56px). Weight inputs use `inputMode="decimal"`.
Fixed bottom nav on mobile, sidebar on ≥1024px. No hover-only interactions. Verify 360/375/390/430/768/1440 in the browser
before calling a page done, including that the header counter never collides with the logo.

## Commands

```
npm run dev          # local dev server
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm run test         # vitest
npm run test:e2e     # playwright
npx supabase db push # apply migrations to the LINKED project (ask the owner first)
```

## Working agreement

Build one phase at a time; after each phase: summary, changed files, tests run, known bugs, how to verify, docs updated,
next step. Ask before connecting external services, installing MCP servers, or running anything against the remote database.
