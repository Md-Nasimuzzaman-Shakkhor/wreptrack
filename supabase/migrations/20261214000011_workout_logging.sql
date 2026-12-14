-- WRepTrack · Migration 11 — Phase 5: workout sessions and highest-weight records.
--
-- Rules enforced here (not only in the app):
--   • one record per exercise per session            unique (session_id, exercise_id)
--   • only ONE open draft per user                    partial unique index
--   • a session is draft → completed | cancelled      (never back); only `status` is writable
--   • a workout needs at least one record to complete
--   • new records only go into the user's own OPEN draft; corrections/deletes also work on finished
--     sessions (owner only) so a typo can always be fixed
--   • re-saving keeps the BEST weight (higher; lower for assisted exercises)
--   • weight is stored as entered (weight, unit) + a generated canonical weight_kg
--   • friends/leaderboard visibility is added in Phase 9 (until then: owner only)

create type public.session_status as enum ('draft', 'completed', 'cancelled');

-- ───────────────────────────── workout_sessions ─────────────────────────────
create table public.workout_sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  workout_day_id uuid,
  title          text not null check (char_length(btrim(title)) between 1 and 40), -- snapshot of the day name
  status         public.session_status not null default 'draft',
  session_date   date not null,                                                    -- the user's local date
  started_at     timestamptz not null default now(),
  completed_at   timestamptz,
  created_at     timestamptz not null default now(),
  unique (id, user_id),
  check ((status = 'completed') = (completed_at is not null)),
  -- deleting a day keeps the history: only the link is cleared (needs PostgreSQL 15+; live is 17)
  foreign key (workout_day_id, user_id) references public.workout_days (id, user_id) on delete set null (workout_day_id)
);
create unique index workout_sessions_one_draft_idx on public.workout_sessions (user_id) where status = 'draft';
create index workout_sessions_user_idx on public.workout_sessions (user_id, status, session_date desc);

-- ───────────────────────────── exercise_records ─────────────────────────────
create table public.exercise_records (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null,
  session_id  uuid not null,
  exercise_id uuid not null references public.exercises (id) on delete restrict, -- history is never silently deleted
  weight      numeric(6,2) not null check (weight >= 0 and weight <= 2000),
  unit        public.weight_unit not null,
  weight_kg   numeric(8,3) generated always as (
                case when unit = 'lb' then round(weight * 0.45359237, 3) else weight end
              ) stored,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (session_id, exercise_id),
  foreign key (session_id, user_id) references public.workout_sessions (id, user_id) on delete cascade
);
create index exercise_records_user_exercise_idx on public.exercise_records (user_id, exercise_id);

-- ───────────────────────────── guard triggers ─────────────────────────────
create function public.workout_sessions_before_insert() returns trigger
language plpgsql set search_path = '' as $$
declare v_title text;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 1));
  -- the user's local date is at most one day away from the server's (UTC) date
  if new.session_date < current_date - 1 or new.session_date > current_date + 1 then
    raise exception 'session date out of range' using errcode = '22008';
  end if;
  if (select count(*) from public.workout_sessions where user_id = new.user_id and session_date = new.session_date) >= 20 then
    raise exception 'session limit reached' using errcode = '54000';
  end if;
  if new.workout_day_id is not null then
    select name into v_title from public.workout_days where id = new.workout_day_id and user_id = new.user_id;
    if v_title is null then
      raise exception 'day not found' using errcode = '23503';
    end if;
    new.title := v_title;
  end if;
  new.status := 'draft';
  new.completed_at := null;
  new.started_at := now();
  return new;
end $$;
create trigger workout_sessions_before_insert before insert on public.workout_sessions
  for each row execute function public.workout_sessions_before_insert();

create function public.workout_sessions_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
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
create trigger workout_sessions_before_update before update on public.workout_sessions
  for each row execute function public.workout_sessions_before_update();

create function public.exercise_records_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_status public.session_status;
  v_conv   public.tracking_convention;
begin
  select status into v_status from public.workout_sessions where id = new.session_id and user_id = new.user_id;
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
create trigger exercise_records_guard before insert or update on public.exercise_records
  for each row execute function public.exercise_records_guard();

-- A finished workout must keep at least one record. (During an account or session cascade the parent row is
-- already gone, so this check passes and cascades are never blocked.)
create function public.exercise_records_keep_one() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.workout_sessions where id = old.session_id and status = 'completed')
     and not exists (select 1 from public.exercise_records where session_id = old.session_id and id <> old.id) then
    raise exception 'a finished workout needs at least one exercise' using errcode = '23514';
  end if;
  return old;
end $$;
create trigger exercise_records_keep_one before delete on public.exercise_records
  for each row execute function public.exercise_records_keep_one();

-- ───────────────────────────── row level security ─────────────────────────────
alter table public.workout_sessions enable row level security;
alter table public.exercise_records enable row level security;

create policy sessions_select_own on public.workout_sessions for select to authenticated
  using (user_id = (select auth.uid()));
create policy sessions_insert_own on public.workout_sessions for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'draft');
create policy sessions_update_own on public.workout_sessions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy records_select_own on public.exercise_records for select to authenticated
  using (user_id = (select auth.uid()));
create policy records_insert_own on public.exercise_records for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy records_update_own on public.exercise_records for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy records_delete_own on public.exercise_records for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.workout_sessions, public.exercise_records from anon, authenticated;
grant select on public.workout_sessions, public.exercise_records to authenticated;
grant insert (user_id, workout_day_id, title, session_date) on public.workout_sessions to authenticated;
grant update (status) on public.workout_sessions to authenticated;
grant insert (user_id, session_id, exercise_id, weight, unit) on public.exercise_records to authenticated;
grant update (weight, unit) on public.exercise_records to authenticated;
grant delete on public.exercise_records to authenticated;

-- ───────────────────────────── functions ─────────────────────────────
-- Save a highest weight. First save creates the record; later saves keep the BEST value:
-- higher is better, except assisted exercises where LOWER assistance is better.
-- out_result: created | raised | kept (an equal-or-better value already saved)
create function public.save_exercise_record(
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
  select status into v_status from public.workout_sessions where id = p_session and user_id = v_uid;
  if v_status is distinct from 'draft' then
    raise exception 'session is not an open draft' using errcode = '55000';
  end if;
  select tracking_convention into v_conv from public.exercises where id = p_exercise;
  if v_conv is null then
    raise exception 'exercise not found' using errcode = '23503';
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

-- "Previous" = the most recent COMPLETED session, before this one, that contains the same exercise.
-- Security invoker: the caller's RLS applies, so it can only ever see the caller's own history.
create function public.previous_record(p_session uuid, p_exercise uuid)
returns table (out_weight numeric, out_unit public.weight_unit, out_weight_kg numeric, out_session_date date, out_session_id uuid)
language sql stable set search_path = '' as $$
  select r.weight, r.unit, r.weight_kg, s.session_date, s.id
  from public.workout_sessions cur
  join public.workout_sessions s
    on s.user_id = cur.user_id and s.status = 'completed' and s.id <> cur.id
   and (s.session_date, s.started_at) < (cur.session_date, cur.started_at)
  join public.exercise_records r on r.session_id = s.id and r.exercise_id = p_exercise
  where cur.id = p_session
  order by s.session_date desc, s.started_at desc
  limit 1
$$;

revoke all on function public.workout_sessions_before_insert() from public, anon, authenticated;
revoke all on function public.workout_sessions_before_update() from public, anon, authenticated;
revoke all on function public.exercise_records_guard() from public, anon, authenticated;
revoke all on function public.exercise_records_keep_one() from public, anon, authenticated;
revoke all on function public.save_exercise_record(uuid, uuid, numeric, public.weight_unit) from public, anon;
revoke all on function public.previous_record(uuid, uuid) from public, anon;
grant execute on function public.save_exercise_record(uuid, uuid, numeric, public.weight_unit) to authenticated;
grant execute on function public.previous_record(uuid, uuid) to authenticated;
