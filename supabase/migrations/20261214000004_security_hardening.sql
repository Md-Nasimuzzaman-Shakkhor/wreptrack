-- WRepTrack · Migration 4 — hardening found by the Phase 2 security review.
-- Each block says what it closes. Nothing here loosens an existing rule.

-- 1) Username availability must ignore letter case. With search_path = '' the citext "=" operator was not found,
--    so "DEV_TESTER_1" looked free while "dev_tester_1" existed. Compare lower-cased text instead.
create or replace function public.is_username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select candidate ~ '^[A-Za-z0-9_]{3,20}$'
     and not exists (
       select 1 from public.profiles p where lower(p.username::text) = lower(candidate)
     );
$$;

-- 2) A rejected gym can no longer be joined (not even by its creator).
create or replace function public.can_join_gym(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.gyms g
    where g.id = target
      and g.status <> 'rejected'
      and (
        g.status = 'verified'
        or g.created_by = (select auth.uid())
        or exists (
          select 1 from public.gym_memberships m
          where m.gym_id = g.id and m.user_id = (select auth.uid())
        )
      )
  );
$$;

-- 3) A suspended or deleted account cannot finish onboarding (and so can never count as a member).
create or replace function public.complete_onboarding()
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
    and p.account_status = 'active'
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

-- 4) Reserved usernames were only blocked in app code, so the API could bypass them; and a finished account
--    could blank its username/display name while still being counted as a member. Enforce both in the database.
create function public.guard_profile_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.username is distinct from old.username
     and new.username is not null
     and lower(new.username::text) in (
       'admin','administrator','root','support','help','system','moderator','mod','staff',
       'wreptrack','signature7','signature7tech','official','null','undefined','me','api'
     ) then
    raise exception 'username is reserved' using errcode = '23514';
  end if;

  if old.onboarding_completed_at is not null and (new.username is null or new.display_name is null) then
    raise exception 'username and display name cannot be removed after onboarding' using errcode = '23514';
  end if;

  return new;
end;
$$;
revoke all on function public.guard_profile_identity() from public, anon, authenticated;

create trigger profiles_guard_identity
  before update on public.profiles
  for each row execute function public.guard_profile_identity();

-- 5) Gym-name squatting: anyone could flood pending gyms and block the real names (unique name+city).
--    Cap pending requests per user, and let a rejected gym free its name again.
create function public.limit_pending_gyms()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null
     and (select count(*) from public.gyms g where g.created_by = new.created_by and g.status = 'pending') >= 3 then
    raise exception 'too many gyms awaiting review' using errcode = '54000';
  end if;
  return new;
end;
$$;
revoke all on function public.limit_pending_gyms() from public, anon, authenticated;

create trigger gyms_limit_pending
  before insert on public.gyms
  for each row execute function public.limit_pending_gyms();

drop index public.gyms_name_city_key;
create unique index gyms_name_city_key
  on public.gyms (lower(btrim(name)), lower(btrim(city)))
  where status <> 'rejected';
