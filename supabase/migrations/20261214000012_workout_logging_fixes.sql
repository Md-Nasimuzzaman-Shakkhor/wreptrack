-- WRepTrack · Migration 12 — fixes found by the Phase 5 two-user test (migration 11 stays untouched).
--
-- 1. Deleting a workout day must keep the workouts done on it. The foreign key clears workout_sessions.workout_day_id
--    ("on delete set null"), but the session guard trigger blocked that update for finished/cancelled sessions and
--    reset it for drafts, so the day could not be deleted at all. The guard now lets that ONE change through
--    (clearing the link while everything else stays identical). Users still cannot do it themselves:
--    they only hold UPDATE on the `status` column.
-- 2. save_exercise_record validates its own inputs (range, and zero only where zero is meaningful), instead of
--    relying on the app and on later triggers.

create or replace function public.workout_sessions_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- the day was deleted: allow only the link to be cleared
  if new.workout_day_id is null and old.workout_day_id is not null
     and new.user_id = old.user_id and new.status = old.status and new.title = old.title
     and new.session_date = old.session_date and new.started_at = old.started_at
     and new.completed_at is not distinct from old.completed_at then
    return new;
  end if;

  if old.status <> 'draft' then
    raise exception 'finished sessions cannot change' using errcode = '55000';
  end if;
  -- only the status may change
  new.id := old.id;
  new.user_id := old.user_id;
  new.workout_day_id := old.workout_day_id;
  new.title := old.title;
  new.session_date := old.session_date;
  new.started_at := old.started_at;
  new.created_at := old.created_at;
  if new.status = 'completed' then
    if not exists (select 1 from public.exercise_records where session_id = old.id) then
      raise exception 'log at least one exercise first' using errcode = '23514';
    end if;
    new.completed_at := now();
  else
    new.completed_at := null;
  end if;
  return new;
end $$;

create or replace function public.save_exercise_record(
  p_session uuid, p_exercise uuid, p_weight numeric, p_unit public.weight_unit
) returns table (out_result text, out_weight numeric, out_unit public.weight_unit, out_weight_kg numeric)
language plpgsql set search_path = '' as $$
declare
  v_uid    uuid := (select auth.uid());
  v_status public.session_status;
  v_conv   public.tracking_convention;
  v_new_kg numeric;
  r        public.exercise_records;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if p_weight is null or p_weight < 0 or p_weight > 2000 then
    raise exception 'weight out of range' using errcode = '23514';
  end if;
  select status into v_status from public.workout_sessions where id = p_session and user_id = v_uid;
  if v_status is distinct from 'draft' then
    raise exception 'session is not an open draft' using errcode = '55000';
  end if;
  select tracking_convention into v_conv from public.exercises where id = p_exercise;
  if v_conv is null then
    raise exception 'exercise not found' using errcode = '23503';
  end if;
  if p_weight = 0 and v_conv not in ('added_load', 'assistance') then
    raise exception 'weight must be above zero' using errcode = '23514';
  end if;
  v_new_kg := case when p_unit = 'lb' then round(p_weight * 0.45359237, 3) else p_weight end;

  select * into r from public.exercise_records where session_id = p_session and exercise_id = p_exercise for update;
  if not found then
    insert into public.exercise_records (user_id, session_id, exercise_id, weight, unit)
    values (v_uid, p_session, p_exercise, p_weight, p_unit) returning * into r;
    return query select 'created'::text, r.weight, r.unit, r.weight_kg;
  elsif (v_conv = 'assistance' and v_new_kg < r.weight_kg) or (v_conv <> 'assistance' and v_new_kg > r.weight_kg) then
    update public.exercise_records set weight = p_weight, unit = p_unit where id = r.id returning * into r;
    return query select 'raised'::text, r.weight, r.unit, r.weight_kg;
  else
    return query select 'kept'::text, r.weight, r.unit, r.weight_kg;
  end if;
end $$;
