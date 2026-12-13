# WRepTrack — Security Notes

## Authentication

- Supabase Auth, phone + password. Sign-up sends an SMS OTP; the account is usable only after `phone_confirmed_at` is set.
- Login (Phase 2) is phone + password. The error message is identical for unknown number and wrong password (no account enumeration). Username login is a possible later addition.
- Sign-up: SMS code first, then password. The profile identity (username, name) is written only after the phone is verified. A phone that already has a finished account signs in instead of re-registering.
- Sessions in HTTP-only cookies via `@supabase/ssr`; refreshed in the Next.js proxy.
- Supabase Auth's built-in rate limits for OTP/sign-in stay on; captcha (Turnstile) can be enabled in Supabase if abuse appears.
- Dev uses Supabase **test phone numbers** with fixed OTPs, so no real SMS is sent and no cost is incurred.
- Phone verification proves control of a number, not legal identity (stated in UI copy).

## Authorisation

- RLS on every table; policies listed in DATABASE_SCHEMA.md. Defaults deny.
- Privacy enforced in SQL (`can_view`), never only in React.
- SECURITY DEFINER functions: `set search_path = ''`, schema-qualified names, `revoke all ... from public`, explicit
  grants, return the minimum columns. Every one is reviewed by the DB/security reviewer agent.
- Admin-only columns (`is_test_account`, `account_status`, gym `status`) excluded from `authenticated` UPDATE grants.

## Secrets

- Browser gets only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (safe because of RLS).
- `SUPABASE_SERVICE_ROLE_KEY` (secret key) used only in `src/lib/supabase/admin.ts` with `import 'server-only'`,
  for account deletion. Never logged, never in chat, never committed.
- `.env*` git-ignored; `.env.example` holds placeholders.

## Privacy

- Phone numbers never leave `auth.users` except to their owner's settings page.
- Search returns a minimal card (username, display name, avatar, RepLog ID).
- Exact phone lookup only for users with `phone_discoverable = true`, rate-limited per caller.
- Weights and charts default to **private**; friends see them only if the owner opts in.

## Input & uploads

- Zod validation in every Server Action; DB check constraints as the last line of defence.
- Avatars: client resize → WebP; Storage bucket enforces ≤ 2 MB and MIME allow-list; path bound to `auth.uid()`.

## Rate limiting

- Auth: Supabase built-ins. App actions (friend requests, gym requests, phone lookup, search) via `check_rate_limit()`
  in Postgres, so limits hold regardless of which server instance handles the request.

## Account lifecycle

- Export: `/api/export` returns the user's own profile, splits, sessions, records, friendships as JSON.
- Deletion: re-authentication → server action with service role deletes the auth user; cascades remove all personal rows;
  avatars removed from Storage.

## Backups & monitoring

- Supabase daily backups (Pro plan adds PITR). Vercel + Supabase logs; optional Sentry in Phase 12 (owner approval).

## Review cadence

Run the `/wrt-security-review` project skill and the DB/security reviewer agent after Phases 2, 5, 7, 9 and before release.
