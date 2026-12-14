# WRepTrack

**TRACK EVERY LIFT. OWN EVERY MILESTONE.**
_WRepTrack — A Signature7 Tech Product._

A mobile-first social strength tracker: pick today's workout, pick an exercise, enter the heaviest weight you lifted,
save, and watch your strength climb. Connect with gym friends, share sessions, and stay consistent.

> Status: **Planning complete — awaiting approval to start Phase 1.** See `docs/PROJECT_PROGRESS.md`.

## Stack

Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Recharts · Supabase (Postgres, Auth, Storage, RLS) · Vitest · Playwright · Vercel

## Getting started (available from Phase 1)

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL + publishable key
npm run dev
npm run audit:db   # live database / RLS audit (throwaway users, needs .env.local)
npm run test:e2e   # Playwright (real browser); E2E_BASE_URL=http://localhost:3100 for a production build
```

## Documentation

- `CLAUDE.md` — rules for AI-assisted development
- `docs/PROJECT_REQUIREMENTS.md` — what we are building
- `docs/PROJECT_ARCHITECTURE.md` — how it is built
- `docs/DATABASE_SCHEMA.md` — data model and security policies
- `docs/DESIGN_SYSTEM.md` — the industrial monochrome design language
- `docs/SECURITY_NOTES.md` — security model
- `docs/TEST_PLAN.md` — test strategy
- `docs/DECISIONS.md` — decision log
- `docs/PROJECT_PROGRESS.md` — phase tracker

---

BUILT UNDER PRESSURE. © Signature7 Tech.
