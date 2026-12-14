-- WRepTrack · Migration 14 — Phase 7: the community member counter and the Home dashboard's recent progress.
--
-- 1. verified_member_count()  — ONE integer for the shared header. SECURITY DEFINER so the browser never needs
--    read access to profiles or auth.users; it returns only the aggregate.
-- 2. recent_progress(days)    — the signed-in user's own recent records with the previous weight and the best weight
--    before each one, so Home can show "latest progression" and "recent personal records" in one small query.
--    SECURITY INVOKER: row-level security still applies, and it also filters on auth.uid() explicitly.

-- ───────────────────────── 1. community member counter ─────────────────────────
create or replace function public.verified_member_count()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)
  from public.profiles p
  join auth.users u on u.id = p.id
  where u.email_confirmed_at is not null          -- email ownership verified by Supabase Auth (trusted source)
    and u.deleted_at is null                      -- auth user not deleted
    and p.onboarding_completed_at is not null     -- finished setup
    and p.account_status = 'active'               -- not suspended / deleted
    and p.is_test_account = false;                -- admin-only flag: development and demo accounts never count
$$;

-- anon is allowed on purpose: the server caches the number with a cookie-less client (same number for everyone).
revoke all on function public.verified_member_count() from public;
grant execute on function public.verified_member_count() to anon, authenticated;

-- ───────────────────────── 2. recent progress for Home ─────────────────────────
-- One row per record I saved in a completed workout in the last p_days days (newest first, max 200).
--   out_previous_kg   = my weight for the same exercise in the workout before this one (null = first time)
--   out_prior_best_kg = my best weight for it in any earlier workout (highest; for assisted exercises the LOWEST)
create or replace function public.recent_progress(p_days integer default 30)
returns table (
  out_session_id     uuid,
  out_session_date   date,
  out_exercise_id    uuid,
  out_slug           text,
  out_name           text,
  out_muscle         public.muscle_group,
  out_art            text,
  out_convention     public.tracking_convention,
  out_weight         numeric,
  out_unit           public.weight_unit,
  out_weight_kg      numeric,
  out_previous_kg    numeric,
  out_prior_best_kg  numeric
)
language sql
stable
set search_path = ''
as $$
  with mine as (
    select s.id as session_id, s.session_date, s.started_at, r.exercise_id, r.weight, r.unit, r.weight_kg,
           e.slug, e.name, e.muscle_group, e.illustration_path, e.tracking_convention
    from public.workout_sessions s
    join public.exercise_records r on r.session_id = s.id
    join public.exercises e on e.id = r.exercise_id
    where s.user_id = (select auth.uid()) and s.status = 'completed'
  ), ranked as (
    select m.*,
           lag(m.weight_kg) over w as previous_kg,
           case when m.tracking_convention = 'assistance'
                then min(m.weight_kg) over (w rows between unbounded preceding and 1 preceding)
                else max(m.weight_kg) over (w rows between unbounded preceding and 1 preceding)
           end as prior_best_kg
    from mine m
    window w as (partition by m.exercise_id order by m.session_date, m.started_at)
  )
  select session_id, session_date, exercise_id, slug, name, muscle_group, illustration_path, tracking_convention,
         weight, unit, weight_kg, previous_kg, prior_best_kg
  from ranked
  where session_date >= current_date - least(greatest(coalesce(p_days, 30), 1), 366)
  order by session_date desc, started_at desc, name
  limit 200
$$;

revoke all on function public.recent_progress(integer) from public, anon;
grant execute on function public.recent_progress(integer) to authenticated;
