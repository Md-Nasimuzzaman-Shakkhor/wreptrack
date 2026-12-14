# WRepTrack — Launch checklist (Phase 12)

Status on 2026-12-15. **The site is live for friend testing at https://wreptrack.vercel.app, but it is NOT ready for a public launch.** Items marked **YOU** need the owner's account (dashboard, money, or a decision); items marked **CLAUDE** are code or checks.

## 1. Blockers (do before inviting the public)

| #   | Item                                                                                                                                                                                                                                                                                                                                                                             | Who                             | State                                                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Rotate the Supabase **secret key** (it was shown in a screenshot): Supabase → API Keys → create new secret key → delete the old `default` one → tell Claude so `.env.local` is updated through the CLI                                                                                                                                                                           | YOU                             | ⏳ open                                                                                                                                                |
| 2   | **Dev login bypass removed** (code, admin client, login/register hooks, settings). `git grep -n DEV-BYPASS -- src tests tools .env.example` returns nothing                                                                                                                                                                                                                      | CLAUDE                          | ✅ done 2026-12-15. The 2 Dev tester accounts were deleted from the live database the same day (their 2 ownerless pending test gyms were deleted too). |
| 3   | Delete the two `@wreptrack.test` Dev tester accounts (they show up in friend search)                                                                                                                                                                                                                                                                                             | CLAUDE (after you say go)       | ⏳ 2 remain                                                                                                                                            |
| 4   | **Real email sender.** Gmail SMTP with an App Password is test-only (≈500 mails/day, spam risk, tied to a personal account). Use Resend or Brevo on your own domain, then set it in Supabase → Authentication → Emails → SMTP.                                                                                                                                                   | YOU (+ CLAUDE pushes templates) | ⏳ Gmail in use                                                                                                                                        |
| 5   | Supabase → Authentication: enable **CAPTCHA (Turnstile)**, confirm "Confirm email" is ON, OTP expiry short, rate limits sensible, "secure password change" ON.                                                                                                                                                                                                                   | YOU                             | ⏳ unchecked                                                                                                                                           |
| 6   | Supabase → Authentication → URL Configuration: Site URL `https://wreptrack.vercel.app` (or your domain), Redirect URLs the same plus `http://localhost:3000/**`                                                                                                                                                                                                                  | YOU                             | ⏳ unconfirmed                                                                                                                                         |
| 7   | **Backups.** Supabase reports `walg_enabled: true`, `pitr_enabled: false` and **zero backups available** for this project, so nothing can be restored today. Pro plan (paid) gives daily backups; check current pricing. Free fallback: a local data-export script (not built, needs your OK to read member data to your computer) or `supabase db dump` (needs Docker Desktop). | YOU decide                      | ⏳ **no backup exists**                                                                                                                                |
| 8   | **Forgot password** — email, emailed code, new password; other devices are signed out                                                                                                                                                                                                                                                                                            | CLAUDE                          | ✅ done 2026-12-15 (e2e tested)                                                                                                                        |
| 9   | **Delete my account** (Profile → Delete my account; password + typed DELETE; removes the account, workouts, friendships and avatar files)                                                                                                                                                                                                                                        | CLAUDE                          | ✅ done 2026-12-15 (e2e proved every trace is removed). Download my data is NOT built — see section 2                                                  |
| 10  | Vercel **Hobby is non-commercial**. A public Signature7 Tech product needs a Pro plan (or another host).                                                                                                                                                                                                                                                                         | YOU                             | ⏳ decision                                                                                                                                            |

## 2. Should do soon

- **Data export ("download my data")** is in spec §22 but is not needed to launch to friends: it is a privacy-law convenience (e.g. EU rules) rather than a safety feature. A small "download my workouts as a file" button is about half a day of work; build it before you open the app to a country with a data-portability law, or if a member asks.
- Custom domain (buy, add in Vercel → Domains, update Supabase URL settings, email sender domain).
- Avatar upload hardening (SECURITY_NOTES open item 1) — needs a scratch Supabase project.
- Gym verification has no admin screen: a "pending" gym stays pending until someone sets `status = 'verified'` in the dashboard.
- Header **bell does nothing** (notifications are not built). Either build them or hide the bell; the spec says every visible control must work.
- Profile editing (name, username, unit, weekly goal, privacy beyond the privacy page) — check what is missing before launch.
- Real-phone checks: iPhone install, a weak connection, Android install.
- Lighthouse on signed-in pages.
- Confirm privacy defaults (activity visible to friends; weights, charts and gym private) are what you want.

## 3. Monitoring

- **Now (free):** Vercel → your project → Logs (server errors, includes the **Reference** number shown on the error page) and Supabase → Logs. `GET /api/health` returns `{"status":"ok"}` for an uptime monitor (e.g. UptimeRobot free tier) — no database touched.
- **Optional:** Sentry for browser + server errors. It is an outside service that would receive error details, so it needs your approval and a DSN you create; not connected.

## 4. Deploy routine (every release)

1. `npm run typecheck && npm run lint && npm run test && npm run build`
2. Migration needed? Preview `npx supabase db push --remote --dry-run`, apply only after the owner agrees, then `npm run audit:db` (must show 0 failed).
3. `npm run test:e2e` (optionally against a production build: `E2E_BASE_URL=http://localhost:3100`).
4. Push to `main` (secret scan first) → Vercel deploys itself in about a minute.
5. After the deploy: open the live site, log in, save one weight, check `/api/health`.
6. Vercel env must contain ONLY `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never `SUPABASE_SERVICE_ROLE_KEY`, never `DEV_BYPASS_LOGIN`.
7. Roll back a bad deploy: Vercel → Deployments → previous one → "Promote to Production". (Database migrations are not rolled back this way; write a new migration.)

## 5. Spec section 26 — what is still unmet (honest list)

- **Phone verification / OTP by SMS:** replaced by email codes by the owner's decision (2026-12-14). Gym "request a new listing" works but has no admin approval screen.
- **Notifications** (`user_notifications`) and the **`motivational_messages` table**: not built (motivation lines are a code file by design).
- **Data export:** not built (account deletion and forgot-password are now built).
- **Rate limiting / CAPTCHA** on sign-up, login and search: only Supabase's built-in limits.
- **Backups:** none restorable today (see blocker 7).
- **Error monitoring:** logs only; no alerting.
- **Every visible control works:** the notifications bell does not.
- **Not run:** a real iPhone, real poor-connection tests, Lighthouse on signed-in pages, an external penetration test.
- Everything else in section 26 (workout logging, progress, friends, counter, mobile, visual, security of data) is covered by the 98-check database audit, 19 Playwright tests and 219 unit tests listed in TEST_PLAN.md.
