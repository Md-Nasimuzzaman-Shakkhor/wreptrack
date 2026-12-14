---
name: release-check
description: Review all required functionality and produce a deployment checklist.
---

Run typecheck, lint, tests, build. Confirm .env.example has placeholders only, RLS on every table, backups configured, no demo numbers in UI, every button works. Compare against spec section 26 acceptance criteria and list unmet items honestly.
BLOCKER: no `@wreptrack.test` users may remain in auth.users (the dev login itself was removed on 2026-12-15; `git grep -n DEV-BYPASS -- src tests tools .env.example` must stay empty, and `DEV_BYPASS_LOGIN` must not exist in any environment, including Vercel).
