---
name: release-check
description: Review all required functionality and produce a deployment checklist.
---

Run typecheck, lint, tests, build. Confirm .env.example has placeholders only, RLS on every table, backups configured, no demo numbers in UI, every button works. Compare against spec section 26 acceptance criteria and list unmet items honestly.
BLOCKER: `git grep -n DEV-BYPASS` must return nothing, `DEV_BYPASS_LOGIN` must not exist in any environment, and no `@wreptrack.test` users may remain in auth.users (see docs/DECISIONS.md "Dev login bypass").
