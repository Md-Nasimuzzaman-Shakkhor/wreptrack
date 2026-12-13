-- WRepTrack · Migration 5 — the member ID is called "WRepCheck ID" (was "RepLog ID").
-- Renames the column (unique constraint and grants follow it), switches the prefix RL- to WRC-,
-- and converts the IDs that already exist. Still read-only for users (not in their update grant).

alter table public.profiles rename column replog_id to wrepcheck_id;

alter table public.profiles
  alter column wrepcheck_id
  set default ('WRC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)));

update public.profiles
   set wrepcheck_id = 'WRC-' || substr(wrepcheck_id, 4)
 where wrepcheck_id like 'RL-%';
