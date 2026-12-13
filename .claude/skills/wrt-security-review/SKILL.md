---
name: wrt-security-review
description: WRepTrack-specific security review of auth, RLS, privacy rules, storage and secrets. (Named wrt- to avoid clashing with the built-in /security-review.)
---

Delegate to the database-security-reviewer agent, then personally grep for: service_role/SERVICE_ROLE outside server-only files, NEXT_PUBLIC_ secrets, .env files tracked by git, tables without 'enable row level security', functions without 'set search_path'. Summarise exploitable findings first.
