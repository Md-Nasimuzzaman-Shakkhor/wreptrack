-- WRepTrack · Migration 1 — accounts, profiles, gyms, avatar storage
-- Security model: RLS on every table; column-level grants limit what users can change;
-- SECURITY DEFINER functions use `set search_path = ''` and schema-qualified names.

create extension if not exists citext with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ───────────────────────── Enums ─────────────────────────
create type public.weight_unit      as enum ('kg', 'lb');
create type public.visibility_level as enum ('private', 'friends', 'public');
create type public.account_status   as enum ('active', 'suspended', 'deleted');
create type public.gym_status       as enum ('pending', 'verified', 'rejected');

-- ───────────────────────── Helpers ─────────────────────────
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ───────────────────────── profiles (1:1 with auth.users) ─────────────────────────
-- Phone numbers are NOT stored here: they live only in auth.users (phone, phone_confirmed_at).
create table public.profiles (
  id                      uuid primary key references auth.users (id) on delete cascade,
  username                extensions.citext unique,
  display_name            text,
  replog_id               text not null unique
                            default ('RL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  avatar_path             text,
  weight_unit             public.weight_unit      not null default 'kg',
  weekly_target           smallint                not null default 4,
  profile_visibility      public.visibility_level not null default 'friends',
  activity_visibility     public.visibility_level not null default 'friends',
  weights_visibility      public.visibility_level not null default 'private',
  charts_visibility       public.visibility_level not null default 'private',
  gym_discoverable        boolean                 not null default false,
  phone_discoverable      boolean                 not null default false,
  onboarding_completed_at timestamptz,
  account_status          public.account_status   not null default 'active',  -- admin-only
  is_test_account         boolean                 not null default false,     -- admin-only
  created_at              timestamptz             not null default now(),
  updated_at              timestamptz             not null default now(),

  constraint profiles_username_format  check (username is null or username::text ~ '^[A-Za-z0-9_]{3,20}$'),
  constraint profiles_display_name_len check (display_name is null or char_length(btrim(display_name)) between 1 and 40),
  constraint profiles_weekly_target    check (weekly_target between 1 and 7),
  constraint profiles_avatar_own_path  check (avatar_path is null or avatar_path like (id::text || '/%'))
);

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Counting index prepared for the community counter (Phase 7).
create index profiles_countable_idx on public.profiles (id)
  where onboarding_completed_at is not null and account_status = 'active' and is_test_account = false;

alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- No INSERT/DELETE policies: rows are created by the trigger below and removed by cascade on account deletion.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- Users may edit ONLY these columns. Admin-only columns (account_status, is_test_account),
-- onboarding_completed_at and replog_id are deliberately absent.
grant update (
  username, display_name, avatar_path, weight_unit, weekly_target,
  profile_visibility, activity_visibility, weights_visibility, charts_visibility,
  gym_discoverable, phone_discoverable
) on public.profiles to authenticated;

-- Create an empty profile row whenever an auth user is created.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── gyms ─────────────────────────
create table public.gyms (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  area          text,
  city          text not null,
  location_text text,
  description   text,
  logo_path     text,
  status        public.gym_status not null default 'pending',  -- admin-only
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),

  constraint gyms_name_len check (char_length(btrim(name)) between 2 and 80),
  constraint gyms_city_len check (char_length(btrim(city)) between 2 and 60)
);

-- Prevent duplicate listings of the same gym in the same city (case-insensitive).
create unique index gyms_name_city_key on public.gyms (lower(btrim(name)), lower(btrim(city)));
create index gyms_name_trgm_idx on public.gyms using gin (name extensions.gin_trgm_ops);
create index gyms_created_by_idx on public.gyms (created_by);

-- ───────────────────────── gym_memberships (one gym per user) ─────────────────────────
create table public.gym_memberships (
  user_id   uuid primary key references public.profiles (id) on delete cascade,
  gym_id    uuid not null references public.gyms (id) on delete cascade,
  joined_at timestamptz not null default now()
);
create index gym_memberships_gym_idx on public.gym_memberships (gym_id);

alter table public.gyms enable row level security;
alter table public.gym_memberships enable row level security;

-- Verified gyms are public to signed-in users; a pending gym is visible to its creator and its members.
create policy gyms_select_visible on public.gyms
  for select to authenticated
  using (
    status = 'verified'
    or created_by = (select auth.uid())
    or exists (
      select 1 from public.gym_memberships m
      where m.gym_id = gyms.id and m.user_id = (select auth.uid())
    )
  );

-- Anyone signed in may REQUEST a gym; it always starts as 'pending' (status column is not insertable).
create policy gyms_insert_request on public.gyms
  for insert to authenticated
  with check (created_by = (select auth.uid()));

revoke all on public.gyms from anon, authenticated;
grant select on public.gyms to authenticated;
grant insert (name, area, city, location_text, description, created_by) on public.gyms to authenticated;

create policy memberships_select_own on public.gym_memberships
  for select to authenticated
  using (user_id = (select auth.uid()));

-- The EXISTS subquery runs under the user's RLS on gyms, so only visible gyms can be joined.
create policy memberships_insert_own on public.gym_memberships
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.gyms g where g.id = gym_id)
  );

create policy memberships_update_own on public.gym_memberships
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.gyms g where g.id = gym_id)
  );

create policy memberships_delete_own on public.gym_memberships
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.gym_memberships from anon, authenticated;
grant select, delete on public.gym_memberships to authenticated;
grant insert (user_id, gym_id) on public.gym_memberships to authenticated;
grant update (gym_id) on public.gym_memberships to authenticated;

-- ───────────────────────── Functions ─────────────────────────

-- Username availability (callable before sign-up). Returns only a boolean.
create function public.is_username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select candidate ~ '^[A-Za-z0-9_]{3,20}$'
     and not exists (
       select 1 from public.profiles p where p.username = candidate::extensions.citext
     );
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

-- Finishes onboarding only if every requirement is genuinely met (checked from trusted auth data).
create function public.complete_onboarding()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  ok boolean;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select
    u.phone_confirmed_at is not null
    and coalesce(u.encrypted_password, '') <> ''
    and p.username is not null
    and p.display_name is not null
    and exists (select 1 from public.gym_memberships m where m.user_id = uid)
  into ok
  from auth.users u
  join public.profiles p on p.id = u.id
  where u.id = uid;

  if not coalesce(ok, false) then
    raise exception 'onboarding requirements not met' using errcode = '22023';
  end if;

  update public.profiles
     set onboarding_completed_at = coalesce(onboarding_completed_at, now())
   where id = uid;
end;
$$;

revoke all on function public.complete_onboarding() from public, anon;
grant execute on function public.complete_onboarding() to authenticated;

-- ───────────────────────── Storage: avatars ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Files must live in a folder named after the user's id: avatars/<uid>/<file>
create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
