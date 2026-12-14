-- WRepTrack · Migration 13 — integrity fixes from the independent Phase 5 review (migrations 11 and 12 stay untouched).
--
-- 1. Account deletion. exercise_records.exercise_id was ON DELETE RESTRICT. Deleting a profile cascades to the user's
--    custom exercises AND (through sessions) to their records, but RESTRICT is checked the moment the exercise row goes,
--    before the records are gone, so a user who had logged a custom exercise could not delete their account
--    (reproduced: "Database error deleting user"). The check is now NO ACTION and deferred to commit, after the cascades.
--    Deleting a single custom exercise that still has saved weights is still refused (error 23503, at commit).
-- 2. Race conditions. "Complete workout" racing with "remove last record" (or a save) could leave a completed workout
--    with no records. Every path that depends on a session's status now takes the session row lock first, so these
--    operations run one after another.
-- 3. save_exercise_record rounds to 2 decimals before comparing (the column stores 2 decimals), and the session lock
--    also removes the double-tap case where two first saves collided on the unique key.

alter table public.exercise_records drop constraint exercise_records_exercise_id_fkey;
alter table public.exercise_records add constraint exercise_records_exercise_id_fkey
  foreign key (exercise_id) references public.exercises (id) on delete no action deferrable initially deferred;

create or replace function public.exercise_records_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_status public.session_status;
  v_conv   public.tracking_convention;
begin
  -- lock the session row so completing/cancelling cannot run at the same moment
  select status into v_status from public.workout_sessions where id = new.session_id and user_id = new.user_id for update;
  if v_status is null then
    raise exception 'session not found' using errcode = '23503';
  end if;
  if v_status = 'cancelled' then
    raise exception 'session is cancelled' using errcode = '55000';
  end if;
  if tg_op = 'INSERT' then
    if v_status <> 'draft' then
      raise exception 'session is finished' using errcode = '55000';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 2));
    if (select count(*) from public.exercise_records where session_id = new.session_id) >= 60 then
      raise exception 'record limit reached' using errcode = '54000';
    end if;
  else
    if new.session_id <> old.session_id or new.exercise_id <> old.exercise_id then
      raise exception 'a record cannot move' using errcode = '55000';
    end if;
  end if;
  -- RLS hides other users' custom exercises, so this also proves the exercise is usable by the caller
  select tracking_convention into v_conv from public.exercises where id = new.exercise_id;
  if v_conv is null then
    raise exception 'exercise not found' using errcode = '23503';
  end if;
  if new.weight = 0 and v_conv not in ('added_load', 'assistance') then
    raise exception 'weight must be above zero' using errcode = '23514';
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function public.exercise_records_keep_one() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_status public.session_status;
begin
  -- lock first, then look. During a cascade the session row is already gone, so nothing is found and nothing blocks.
  select status into v_status from public.workout_sessions where id = old.session_id for update;
  if v_status = 'completed'
     and not exists (select 1 from public.exercise_records where session_id = old.session_id and id <> old.id) then
    raise exception 'a finished workout needs at least one exercise' using errcode = '23514';
  end if;
  return old;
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
  if p_weight is null then
    raise exception 'weight out of range' using errcode = '23514';
  end if;
  p_weight := round(p_weight, 2);
  if p_weight < 0 or p_weight > 2000 then
    raise exception 'weight out of range' using errcode = '23514';
  end if;
  -- lock the session row: serialises with complete/discard and with a second tap on Save
  select status into v_status from public.workout_sessions where id = p_session and user_id = v_uid for update;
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
