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

## 4. Phone sign-in (dashboard → Authentication)
- **Sign In / Providers → Phone:** enable it.
- **For development**, add a *test phone number* with a fixed code (Phone provider settings → "Test Phone Numbers and OTPs"), e.g. your own number with code `123456`. No SMS is sent or paid for.
- **For real SMS** (production), choose a provider (e.g. Twilio Verify) and add its credentials in that same panel. Credentials go in the Supabase dashboard only.
- **Attack protection:** keep rate limits at their defaults.

## 5. Generate typed database code (after db push)
```
npx supabase gen types --remote --lang typescript --schema public > src/lib/supabase/database.types.ts
```

## 6. Run
```
npm run dev
```

## 7. Dev login bypass (test phase only)
Lets you sign in without an SMS code on your own computer.
1. Dashboard → **Project Settings → API Keys** → copy the **secret** key (starts `sb_secret_`). Treat it like a password.
2. Paste it into `.env.local` as `SUPABASE_SERVICE_ROLE_KEY=...` (never into chat, never committed).
3. `.env.local` must contain `DEV_BYPASS_LOGIN=true`, then restart `npm run dev`.
4. `/login` shows **Dev tester 1 / 2** buttons. Remove all of this before launch (see docs/DECISIONS.md).
