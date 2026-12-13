-- WRepTrack · Migration 8 — small hardening after the Phase 3 security review.
-- 1) gym_member_count answers only for gyms the caller may actually join (same rule as can_join_gym:
--    verified gyms, or a pending gym the caller created; never rejected gyms).
-- 2) The limit trigger takes a per-user lock so two parallel requests cannot both slip past the limit.

create or replace function public.gym_member_count(target uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)
  from public.gym_memberships m
  join public.profiles p on p.id = m.user_id
  join auth.users u on u.id = p.id
  where m.gym_id = target
    and p.onboarding_completed_at is not null
    and p.account_status = 'active'
    and p.is_test_account = false
    and u.email_confirmed_at is not null
    and u.deleted_at is null
    and exists (
      select 1 from public.gyms g
      where g.id = target
        and (g.status = 'verified' or (g.status = 'pending' and g.created_by = (select auth.uid())))
    );
$$;

revoke all on function public.gym_member_count(uuid) from public, anon;
grant execute on function public.gym_member_count(uuid) to authenticated;

create or replace function public.workout_limits() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- One lock per user for the rest of this transaction: parallel inserts queue up instead of racing.
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if tg_table_name = 'workout_splits' then
    if (select count(*) from public.workout_splits where user_id = new.user_id) >= 10 then
      raise exception 'routine limit reached' using errcode = '54000';
    end if;
  elsif tg_table_name = 'workout_days' then
    if (select count(*) from public.workout_days where split_id = new.split_id) >= 14 then
      raise exception 'day limit reached' using errcode = '54000';
    end if;
  else
    if (select count(*) from public.workout_day_exercises where day_id = new.day_id) >= 30 then
      raise exception 'exercise limit reached' using errcode = '54000';
    end if;
  end if;
  return new;
end $$;
