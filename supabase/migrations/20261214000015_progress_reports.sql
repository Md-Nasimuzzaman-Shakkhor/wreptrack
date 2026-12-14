-- WRepTrack · Migration 15 — Phase 8: monthly progress reports.
--
-- records_between(from, to) returns the signed-in user's OWN records from COMPLETED workouts dated between two days,
-- each with the weight in the workout before it and the best weight in any earlier workout (highest; for assisted
-- exercises the LOWEST). It is the same shape as recent_progress (migration 14) but for any date range, so a monthly
-- report can be built from one small query instead of downloading the whole history.
--   - SECURITY INVOKER: row-level security still applies, and the function also filters on auth.uid().
--   - the window runs over ALL of the user's completed history, then the date filter is applied, so the "previous" and
--     "best before" values are right even for the first record of a month.
--   - range capped at 400 days and 1000 rows.

create or replace function public.records_between(p_from date, p_to date)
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
    window w as (partition by m.exercise_id order by m.session_date, m.started_at, m.session_id)
  )
  select session_id, session_date, exercise_id, slug, name, muscle_group, illustration_path, tracking_convention,
         weight, unit, weight_kg, previous_kg, prior_best_kg
  from ranked
  where p_from is not null and p_to is not null
    and session_date >= p_from
    and session_date <= least(p_to, p_from + 400)
  order by session_date desc, started_at desc, name
  limit 1000
$$;

revoke all on function public.records_between(date, date) from public, anon;
grant execute on function public.records_between(date, date) to authenticated;
