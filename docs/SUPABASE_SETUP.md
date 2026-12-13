# Supabase setup (owner steps)

Do these once per Supabase project. **Never paste secret keys into chat or commit them.**

## 1. Local env file
Create `.env.local` in the project root (it is git-ignored) from `.env.example`:

```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable (or anon) key>
```
Find both in the Supabase dashboard → **Project Settings → API**. Use the *publishable/anon* key only.
Leave `SUPABASE_SERVICE_ROLE_KEY` empty for now (needed in a later phase, server-only).

## 2. Log in and link the CLI
```
npx supabase login
npx supabase link --project-ref <your-project-ref>
```
The project ref is the part of the URL before `.supabase.co`.

## 3. Push the database setup
```
npx supabase db push --remote
```
This CLI version (3.x) targets a local database by default, so `--remote` is required for your hosted project. Read-only SQL checks: `npx supabase db query --remote --read-only "select ..."`.
Applies `supabase/migrations/*.sql` (tables, security policies, avatar storage).

## 4. Email sign-in (dashboard → Authentication)
- **Sign In / Providers → Email** is on by default with "Confirm email" enabled. Leave it on.
- **Email templates** ("Confirm signup" and "Magic Link"): the default emails contain a LINK, not a code. WRepTrack asks for a code, so both templates must include `{{ .Token }}`, e.g. `Your WRepTrack code: {{ .Token }}`. (Can also be pushed with `supabase config push`.)
- **Code length:** Authentication → Email → "Email OTP Length" = 6 (the app accepts 6-8).
- **Sending limits:** the built-in mailer only emails your own team's addresses and is capped at a few emails per hour. Before real users: add custom SMTP (Authentication → SMTP Settings; e.g. Resend/Brevo) so any address can receive codes.

## 5. Generate typed database code (after db push)
```
npx supabase gen types --remote --lang typescript --schema public > src/lib/supabase/database.types.ts
```

## 6. Run
```
npm run dev
```

## 7. Dev login bypass (test phase only)
Lets you sign in without an email code on your own computer.
1. Dashboard → **Project Settings → API Keys** → copy the **secret** key (starts `sb_secret_`). Treat it like a password.
2. Paste it into `.env.local` as `SUPABASE_SERVICE_ROLE_KEY=...` (never into chat, never committed).
3. `.env.local` must contain `DEV_BYPASS_LOGIN=true`, then restart `npm run dev`.
4. `/login` shows **Dev tester 1 / 2** buttons. Remove all of this before launch (see docs/DECISIONS.md).
