# WRepTrack — Project Requirements (condensed)

Condensed from the owner's master specification ("WRepTrack — Complete Master Product & Development Specification",
sections 01–28). Section numbers in brackets refer to that spec. Where this file and the spec disagree, the spec wins —
tell the owner and fix this file.

## Product [02]

Social workout tracker focused on the **highest weight successfully lifted per exercise per session**, previous-session
comparison, illustrated exercises, progress charts, calendar, gym friends, consistency leaderboard.
Not in MVP: sets, reps, rest timers, AI coaching, calories, meals, volume.

## Branding [03–05, 21]

- WRepTrack is the primary identity; "A Signature7 Tech Product" attribution visible on landing, auth, onboarding,
  sidebar, mobile header, all main sections, exercise detail, reports, profile, footer, share cards.
- Monochrome palette (Obsidian, Carbon, Gunmetal, Steel, Titanium, Platinum). Anton / Bebas Neue / Teko / Inter.
- Wordmark, WR barbell monogram, app icon, favicon, Signature7 Tech lockup.
- Centralised motivational messages; one restrained, page-specific line per main page.

## Accounts [07]

Display name, unique username, unique verified email (code), password, gym, optional avatar, weight unit (kg/lb).
Onboarding: details → email code → password → gym (join or request) → avatar → split → weekly goal → Home.
Email never shown publicly. Discovery: username, WRepCheck ID, gym (if discoverable). Phone sign-in and phone lookup are out of scope for now.

## Community count [08, 20] — mandatory

Shared header badge "1,284 MEMBERS" on Home, Workout, Progress, Friends, Profile, exercise detail; compact on mobile.
Counts unique accounts that are email-verified, onboarded, active, not deleted, not test. Secure aggregate function,
~5 min server cache, no fake numbers on failure. Future counters (gym, friends, monthly) designed for but not built.

## Gyms [09]

Directory (name, location, area, city, logo, description, member count, verification). Search, join, request new,
de-duplicate, admin moderation.

## Workout splits [10]

Templates: Back+Biceps, Chest+Triceps, Shoulders, Legs, PPL, Upper/Lower, Bro Split, Full Body, Custom.
Create/rename days, combine muscle groups, add/remove/reorder exercises, multiple routines. No fixed weekdays.

## Exercise library [11]

6 groups × 12 exercises (lists in spec §11), each with original faceless monochrome illustration, ID, name, group,
equipment, description, tracking convention, aliases, active flag. Search, filter (group, equipment), recent,
private custom exercises. Variants kept separate.

## Workout logging [12]

Pick day → exercise cards → detail page (big illustration, previous highest + date, today's input, difference, chart,
save). Decimal kg/lb. One record per exercise per session, highest kept. Edit/delete. Complete session updates
calendar, progress, reports, friend feed. Resumable drafts; drafts never count as completed.

## Exercise graph [13]

Date × weight, one point per completed session, latest + PB highlighted, values visible, filters 7d/30d/3m/6m/all.
Never fabricate, never hide decreases.

## Home [14]

Avatar, name, gym, today's workout shortcut, monthly total, weekly consistency vs personal target, month calendar
(completed / rest / unrecorded / today, navigable), recent history, latest progression, recent PRs, community count in header.

## Progress [15]

Per-exercise history, PBs, monthly comparisons, previous-session differences, filters; monthly report (sessions,
training days, consistency, most frequent workout, increased/unchanged/reduced exercises, PRs); session history.

## Friends [16]

Search (username, WRepCheck ID, gym), requests accept/reject/remove, friend profile by permission,
daily activity feed ("RAHIM — BACK + BICEPS — COMPLETED TODAY"), same-exercise comparison, weekly consistency
leaderboard, granular privacy (profile, activity, weights, charts, gym discoverability) enforced by RLS.

## Profile & settings [17]

Show profile, WRepCheck ID, gym, joined date, split, target, unit. Edit profile/photo/gym/routine/goal/unit/privacy,
change password, email verified status, data export, account deletion, logout.

## Mobile & PWA [18, 23]

Mobile-first (360px+), bottom nav, ≥44–48px targets, numeric keyboard, no hover dependence, installable PWA,
local draft recovery, offline draft sync without duplicates, status SAVED / SAVING / OFFLINE DRAFT / SYNC FAILED.
Fast on slow networks, accessible, reduced motion.

## Security [22]

Supabase Auth + email code, RLS everywhere, server validation, private emails, secure uploads (type/size), rate limiting,
backups, export, deletion, admin authorisation, no service-role key in the browser, `.env.example` only.

## Process [24–28]

Plan first, phase by phase (12 phases, §25), docs kept current, project subagents/skills/hooks, Git milestones,
visual verification at 360/375/390/430/768/1440 before a page is "done", acceptance criteria in §26.
