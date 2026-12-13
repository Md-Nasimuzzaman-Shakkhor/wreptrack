# Supabase setup (owner steps)

Do these once per Supabase project. **Never paste secret keys into chat or commit them.**

## 1. Local env file

Create `.env.local` in the project root (it is git-ignored) from `.env.example`:

```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable (or anon) key>
```

Find both in the Supabase dashboard → **Project Settings → API**. Use the _publishable/anon_ key only.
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
- **The built-in mailer cannot send codes.** On the free plan with Supabase's default email service: (a) the emails are fixed links, not codes, so the code screen cannot be used; (b) only your own team's addresses receive mail; (c) it is capped at a few emails per hour. Editing templates through the API is refused ("not available for free tier projects using the default email provider").
- **Fix = custom SMTP** (Authentication → **SMTP Settings** → Enable custom SMTP). It is free and unlocks templates and any recipient.
  - For testing: Gmail. Host `smtp.gmail.com`, port `465`, username = your Gmail address, password = a Google **App Password** (Google account → Security → 2-Step Verification must be on → App passwords). Sender email = the same Gmail, sender name = `WRepTrack`. About 500 emails/day, fine for development.
  - For launch: a transactional service (e.g. Resend or Brevo) with your own domain, so mail is not sent "from a Gmail address".
  - The password goes only into the Supabase dashboard form. Never into chat, never into the repo.
- **After SMTP is on**, push the code-showing templates and the 6-digit length (they live in `ops/supabase-auth/`, a deliberately tiny config that touches nothing else):
  `npx supabase config diff --remote=<project-ref> --workdir ops/supabase-auth` then `npx supabase config push --remote=<project-ref> --workdir ops/supabase-auth`
  (Never push the full `supabase/config.jsonc` to the hosted project: its local defaults would overwrite hosted settings.)
- The app accepts 6-8 digit codes, so the length setting is optional.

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
