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
