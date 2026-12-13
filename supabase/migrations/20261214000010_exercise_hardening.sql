-- WRepTrack · Migration 10 — Phase 4 security-review hardening (defence in depth; no behaviour change)
-- 1. illustration_path can only ever be a local SVG path under /exercises/ (or empty).
-- 2. The custom-exercise limit lock uses a 64-bit key (fewer accidental lock sharing between users).

alter table public.exercises
  add constraint exercises_illustration_path_check
  check (illustration_path is null or illustration_path ~ '^/exercises/[a-z0-9-]+/[a-z0-9-]+\.svg$');

create or replace function public.exercises_before_insert() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.owner_id is not null then
    perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 0));
    if (select count(*) from public.exercises where owner_id = new.owner_id) >= 30 then
      raise exception 'custom exercise limit reached' using errcode = '54000';
    end if;
    new.slug := 'my-' || replace(gen_random_uuid()::text, '-', '');
    new.illustration_path := null;
    new.is_active := true;
  end if;
  return new;
end $$;
revoke all on function public.exercises_before_insert() from public, anon, authenticated;
