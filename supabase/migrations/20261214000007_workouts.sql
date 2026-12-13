-- WRepTrack · Migration 7 — exercises, workout routines (splits), days, assigned exercises, gym member count.
--
-- Plain-language summary
--   * `exercises`: the shared catalogue (72 seeded rows, same for everyone, read-only) + room for each user's
--     private custom exercises later (owner_id set). Illustrations and descriptions arrive in Phase 4.
--   * `workout_splits` (a "routine"), `workout_days` (e.g. "Back + Biceps") and `workout_day_exercises`.
--     Every row carries user_id and is only visible to / changeable by its owner (RLS). Composite foreign keys
--     (id, user_id) guarantee a day can never point at someone else's routine, with no cross-table policy queries.
--   * Small guard rails: at most 10 routines per user, 14 days per routine, 30 exercises per day.
--   * Functions run as the CALLING user (security invoker), so RLS still protects everything they touch.
--   * `gym_member_count(gym)` returns ONE integer (never member rows) for gyms the caller may see.

create type public.muscle_group as enum ('back', 'chest', 'shoulders', 'biceps', 'triceps', 'legs');
create type public.equipment_type as enum ('barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'smith', 'ez_bar');
create type public.tracking_convention as enum (
  'total_with_bar',  -- barbell / EZ-bar / smith: total weight INCLUDING the bar
  'per_dumbbell',    -- weight of ONE dumbbell
  'machine_stack',   -- as displayed on the stack / loaded on the machine
  'added_load',      -- bodyweight moves: extra weight added (0 = bodyweight only)
  'assistance'       -- assisted machines: assistance weight, LOWER is better
);

-- ───────────────────────────── exercises ─────────────────────────────
create table public.exercises (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 90),
  name                text not null check (char_length(btrim(name)) between 1 and 80),
  muscle_group        public.muscle_group not null,
  equipment           public.equipment_type not null,
  tracking_convention public.tracking_convention not null,
  description         text check (description is null or char_length(description) <= 600),
  illustration_path   text,
  aliases             text[] not null default '{}',
  is_active           boolean not null default true,
  owner_id            uuid references public.profiles (id) on delete cascade, -- null = shared catalogue
  created_at          timestamptz not null default now()
);
create index exercises_muscle_idx on public.exercises (muscle_group) where is_active;
create index exercises_owner_idx on public.exercises (owner_id) where owner_id is not null;
create index exercises_name_trgm_idx on public.exercises using gin (name extensions.gin_trgm_ops);

alter table public.exercises enable row level security;
create policy exercises_select_visible on public.exercises
  for select to authenticated
  using ((owner_id is null and is_active) or owner_id = (select auth.uid()));
revoke all on public.exercises from anon, authenticated;
grant select on public.exercises to authenticated;   -- writes (custom exercises) are added in Phase 4

-- ───────────────────────────── routines ─────────────────────────────
create table public.workout_splits (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  name         text not null check (char_length(btrim(name)) between 1 and 40),
  template_key text check (template_key is null or template_key ~ '^[a-z0-9-]{1,40}$'),
  is_active    boolean not null default false,
  created_at   timestamptz not null default now(),
  unique (id, user_id)
);
create index workout_splits_user_idx on public.workout_splits (user_id, created_at);
create unique index workout_splits_one_active on public.workout_splits (user_id) where is_active;

create table public.workout_days (
  id            uuid primary key default gen_random_uuid(),
  split_id      uuid not null,
  user_id       uuid not null,
  name          text not null check (char_length(btrim(name)) between 1 and 40),
  muscle_groups public.muscle_group[] not null default '{}' check (cardinality(muscle_groups) <= 6),
  position      integer not null default 0 check (position between 0 and 100),
  created_at    timestamptz not null default now(),
  unique (id, user_id),
  foreign key (split_id, user_id) references public.workout_splits (id, user_id) on delete cascade
);
create index workout_days_split_idx on public.workout_days (split_id, position);

create table public.workout_day_exercises (
  day_id      uuid not null,
  user_id     uuid not null,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  position    integer not null default 0 check (position between 0 and 100),
  created_at  timestamptz not null default now(),
  primary key (day_id, exercise_id),
  foreign key (day_id, user_id) references public.workout_days (id, user_id) on delete cascade
);
create index workout_day_exercises_exercise_idx on public.workout_day_exercises (exercise_id);

-- ───────────────────────────── guard rails ─────────────────────────────
create function public.workout_limits() returns trigger
language plpgsql set search_path = '' as $$
begin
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
create trigger workout_splits_limit before insert on public.workout_splits
  for each row execute function public.workout_limits();
create trigger workout_days_limit before insert on public.workout_days
  for each row execute function public.workout_limits();
create trigger workout_day_exercises_limit before insert on public.workout_day_exercises
  for each row execute function public.workout_limits();

-- ───────────────────────────── RLS (owner only) ─────────────────────────────
alter table public.workout_splits enable row level security;
alter table public.workout_days enable row level security;
alter table public.workout_day_exercises enable row level security;

create policy splits_select_own on public.workout_splits for select to authenticated using (user_id = (select auth.uid()));
create policy splits_insert_own on public.workout_splits for insert to authenticated with check (user_id = (select auth.uid()));
create policy splits_update_own on public.workout_splits for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy splits_delete_own on public.workout_splits for delete to authenticated using (user_id = (select auth.uid()));

create policy days_select_own on public.workout_days for select to authenticated using (user_id = (select auth.uid()));
create policy days_insert_own on public.workout_days for insert to authenticated with check (user_id = (select auth.uid()));
create policy days_update_own on public.workout_days for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy days_delete_own on public.workout_days for delete to authenticated using (user_id = (select auth.uid()));

create policy day_exercises_select_own on public.workout_day_exercises for select to authenticated using (user_id = (select auth.uid()));
-- An exercise can be added only if the caller may see it (shared & active, or their own custom exercise).
create policy day_exercises_insert_own on public.workout_day_exercises for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.exercises e where e.id = exercise_id)
  );
create policy day_exercises_update_own on public.workout_day_exercises for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy day_exercises_delete_own on public.workout_day_exercises for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.workout_splits, public.workout_days, public.workout_day_exercises from anon, authenticated;
grant select, delete on public.workout_splits, public.workout_days, public.workout_day_exercises to authenticated;
grant insert (user_id, name, template_key, is_active) on public.workout_splits to authenticated;
grant update (name, is_active) on public.workout_splits to authenticated;
grant insert (split_id, user_id, name, muscle_groups, position) on public.workout_days to authenticated;
grant update (name, muscle_groups, position) on public.workout_days to authenticated;
grant insert (day_id, user_id, exercise_id, position) on public.workout_day_exercises to authenticated;
grant update (position) on public.workout_day_exercises to authenticated;

-- ───────────────────────────── shared catalogue (72 exercises) ─────────────────────────────
insert into public.exercises (slug, name, muscle_group, equipment, tracking_convention, aliases) values
  ('lat-pulldown', 'Lat Pulldown', 'back', 'cable', 'machine_stack', array['lat pull down','pulldown']::text[]),
  ('wide-grip-lat-pulldown', 'Wide-Grip Lat Pulldown', 'back', 'cable', 'machine_stack', array['wide pulldown']::text[]),
  ('close-grip-lat-pulldown', 'Close-Grip Lat Pulldown', 'back', 'cable', 'machine_stack', array['close grip pulldown','narrow pulldown']::text[]),
  ('seated-cable-row', 'Seated Cable Row', 'back', 'cable', 'machine_stack', array['cable row','low row']::text[]),
  ('chest-supported-row', 'Chest-Supported Row', 'back', 'machine', 'machine_stack', array['supported row']::text[]),
  ('barbell-bent-over-row', 'Barbell Bent-Over Row', 'back', 'barbell', 'total_with_bar', array['bent over row','barbell row']::text[]),
  ('single-arm-dumbbell-row', 'Single-Arm Dumbbell Row', 'back', 'dumbbell', 'per_dumbbell', array['one arm row','dumbbell row']::text[]),
  ('t-bar-row', 'T-Bar Row', 'back', 'barbell', 'total_with_bar', array['t bar row']::text[]),
  ('straight-arm-pulldown', 'Straight-Arm Pulldown', 'back', 'cable', 'machine_stack', array['straight arm pushdown']::text[]),
  ('assisted-pull-up', 'Assisted Pull-Up', 'back', 'machine', 'assistance', array['assisted pullup','assisted chin up']::text[]),
  ('pull-up', 'Pull-Up', 'back', 'bodyweight', 'added_load', array['pullup','chin up']::text[]),
  ('deadlift', 'Deadlift', 'back', 'barbell', 'total_with_bar', array['conventional deadlift']::text[]),
  ('barbell-bench-press', 'Barbell Bench Press', 'chest', 'barbell', 'total_with_bar', array['bench press','flat bench','bench']::text[]),
  ('incline-barbell-press', 'Incline Barbell Press', 'chest', 'barbell', 'total_with_bar', array['incline bench']::text[]),
  ('decline-bench-press', 'Decline Bench Press', 'chest', 'barbell', 'total_with_bar', array['decline press']::text[]),
  ('flat-dumbbell-press', 'Flat Dumbbell Press', 'chest', 'dumbbell', 'per_dumbbell', array['dumbbell bench press']::text[]),
  ('incline-dumbbell-press', 'Incline Dumbbell Press', 'chest', 'dumbbell', 'per_dumbbell', array['incline db press']::text[]),
  ('dumbbell-chest-fly', 'Dumbbell Chest Fly', 'chest', 'dumbbell', 'per_dumbbell', array['db fly','chest fly']::text[]),
  ('cable-chest-fly', 'Cable Chest Fly', 'chest', 'cable', 'machine_stack', array['cable fly']::text[]),
  ('pec-deck-fly', 'Pec Deck Fly', 'chest', 'machine', 'machine_stack', array['pec deck','butterfly']::text[]),
  ('push-ups', 'Push-Ups', 'chest', 'bodyweight', 'added_load', array['pushups','press ups']::text[]),
  ('machine-chest-press', 'Machine Chest Press', 'chest', 'machine', 'machine_stack', array['chest press machine']::text[]),
  ('smith-machine-bench-press', 'Smith Machine Bench Press', 'chest', 'smith', 'total_with_bar', array['smith bench']::text[]),
  ('cable-crossover', 'Cable Crossover', 'chest', 'cable', 'machine_stack', array['cable cross']::text[]),
  ('seated-shoulder-press', 'Seated Shoulder Press', 'shoulders', 'dumbbell', 'per_dumbbell', array['seated overhead press','shoulder press']::text[]),
  ('standing-barbell-press', 'Standing Barbell Press', 'shoulders', 'barbell', 'total_with_bar', array['overhead press','military press']::text[]),
  ('dumbbell-shoulder-press', 'Dumbbell Shoulder Press', 'shoulders', 'dumbbell', 'per_dumbbell', array['db shoulder press']::text[]),
  ('arnold-press', 'Arnold Press', 'shoulders', 'dumbbell', 'per_dumbbell', '{}'::text[]),
  ('dumbbell-lateral-raise', 'Dumbbell Lateral Raise', 'shoulders', 'dumbbell', 'per_dumbbell', array['side raise','lateral raise']::text[]),
  ('cable-lateral-raise', 'Cable Lateral Raise', 'shoulders', 'cable', 'machine_stack', array['cable side raise']::text[]),
  ('front-dumbbell-raise', 'Front Dumbbell Raise', 'shoulders', 'dumbbell', 'per_dumbbell', array['front raise']::text[]),
  ('rear-delt-fly', 'Rear Delt Fly', 'shoulders', 'dumbbell', 'per_dumbbell', array['rear delt raise','reverse fly']::text[]),
  ('reverse-pec-deck', 'Reverse Pec Deck', 'shoulders', 'machine', 'machine_stack', array['rear delt machine']::text[]),
  ('face-pull', 'Face Pull', 'shoulders', 'cable', 'machine_stack', array['rope face pull']::text[]),
  ('upright-row', 'Upright Row', 'shoulders', 'barbell', 'total_with_bar', '{}'::text[]),
  ('machine-shoulder-press', 'Machine Shoulder Press', 'shoulders', 'machine', 'machine_stack', array['shoulder press machine']::text[]),
  ('standing-barbell-curl', 'Standing Barbell Curl', 'biceps', 'barbell', 'total_with_bar', array['barbell curl']::text[]),
  ('ez-bar-curl', 'EZ-Bar Curl', 'biceps', 'ez_bar', 'total_with_bar', array['ez curl','curl bar curl']::text[]),
  ('dumbbell-biceps-curl', 'Dumbbell Biceps Curl', 'biceps', 'dumbbell', 'per_dumbbell', array['db curl','bicep curl']::text[]),
  ('hammer-curl', 'Hammer Curl', 'biceps', 'dumbbell', 'per_dumbbell', '{}'::text[]),
  ('incline-dumbbell-curl', 'Incline Dumbbell Curl', 'biceps', 'dumbbell', 'per_dumbbell', array['incline curl']::text[]),
  ('preacher-curl', 'Preacher Curl', 'biceps', 'ez_bar', 'total_with_bar', array['scott curl']::text[]),
  ('cable-biceps-curl', 'Cable Biceps Curl', 'biceps', 'cable', 'machine_stack', array['cable curl']::text[]),
  ('concentration-curl', 'Concentration Curl', 'biceps', 'dumbbell', 'per_dumbbell', '{}'::text[]),
  ('spider-curl', 'Spider Curl', 'biceps', 'dumbbell', 'per_dumbbell', '{}'::text[]),
  ('reverse-curl', 'Reverse Curl', 'biceps', 'ez_bar', 'total_with_bar', '{}'::text[]),
  ('cross-body-hammer-curl', 'Cross-Body Hammer Curl', 'biceps', 'dumbbell', 'per_dumbbell', array['cross body curl']::text[]),
  ('machine-biceps-curl', 'Machine Biceps Curl', 'biceps', 'machine', 'machine_stack', array['biceps machine']::text[]),
  ('cable-triceps-pushdown', 'Cable Triceps Pushdown', 'triceps', 'cable', 'machine_stack', array['tricep pushdown','pushdown']::text[]),
  ('rope-pushdown', 'Rope Pushdown', 'triceps', 'cable', 'machine_stack', array['rope triceps pushdown']::text[]),
  ('overhead-cable-extension', 'Overhead Cable Extension', 'triceps', 'cable', 'machine_stack', array['overhead triceps extension']::text[]),
  ('dumbbell-overhead-extension', 'Dumbbell Overhead Extension', 'triceps', 'dumbbell', 'per_dumbbell', array['overhead dumbbell extension']::text[]),
  ('skull-crushers', 'Skull Crushers', 'triceps', 'barbell', 'total_with_bar', array['lying triceps extension']::text[]),
  ('close-grip-bench-press', 'Close-Grip Bench Press', 'triceps', 'barbell', 'total_with_bar', array['close grip bench']::text[]),
  ('triceps-kickback', 'Triceps Kickback', 'triceps', 'dumbbell', 'per_dumbbell', array['kickback']::text[]),
  ('diamond-push-up', 'Diamond Push-Up', 'triceps', 'bodyweight', 'added_load', array['close push up']::text[]),
  ('ez-bar-skull-crusher', 'EZ-Bar Skull Crusher', 'triceps', 'ez_bar', 'total_with_bar', array['ez skull crusher']::text[]),
  ('single-arm-cable-extension', 'Single-Arm Cable Extension', 'triceps', 'cable', 'machine_stack', array['one arm pushdown']::text[]),
  ('reverse-grip-pushdown', 'Reverse-Grip Pushdown', 'triceps', 'cable', 'machine_stack', array['underhand pushdown']::text[]),
  ('assisted-triceps-dip', 'Assisted Triceps Dip', 'triceps', 'machine', 'assistance', array['assisted dip']::text[]),
  ('barbell-squat', 'Barbell Squat', 'legs', 'barbell', 'total_with_bar', array['squat','back squat']::text[]),
  ('leg-press', 'Leg Press', 'legs', 'machine', 'machine_stack', '{}'::text[]),
  ('hack-squat', 'Hack Squat', 'legs', 'machine', 'machine_stack', '{}'::text[]),
  ('leg-extension', 'Leg Extension', 'legs', 'machine', 'machine_stack', array['quad extension']::text[]),
  ('lying-leg-curl', 'Lying Leg Curl', 'legs', 'machine', 'machine_stack', array['hamstring curl']::text[]),
  ('seated-leg-curl', 'Seated Leg Curl', 'legs', 'machine', 'machine_stack', '{}'::text[]),
  ('romanian-deadlift', 'Romanian Deadlift', 'legs', 'barbell', 'total_with_bar', array['rdl']::text[]),
  ('dumbbell-lunges', 'Dumbbell Lunges', 'legs', 'dumbbell', 'per_dumbbell', array['lunges']::text[]),
  ('bulgarian-split-squat', 'Bulgarian Split Squat', 'legs', 'dumbbell', 'per_dumbbell', array['split squat']::text[]),
  ('standing-calf-raise', 'Standing Calf Raise', 'legs', 'machine', 'machine_stack', array['calf raise']::text[]),
  ('seated-calf-raise', 'Seated Calf Raise', 'legs', 'machine', 'machine_stack', '{}'::text[]),
  ('hip-thrust', 'Hip Thrust', 'legs', 'barbell', 'total_with_bar', array['glute bridge']::text[]);
-- ───────────────────────────── functions ─────────────────────────────
-- Create a routine, its days and their exercises in ONE transaction (all or nothing).
-- p_days = [{"name": "...", "muscle_groups": ["back"], "exercises": ["lat-pulldown", ...]}, ...]
-- The first routine a user creates becomes their active one. Unknown exercise slugs are skipped.
create function public.create_split(p_name text, p_template_key text, p_days jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_split uuid;
  v_day uuid;
  d jsonb;
  s text;
  i integer := 0;
  j integer;
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if jsonb_typeof(p_days) is distinct from 'array' then raise exception 'days must be an array'; end if;

  insert into public.workout_splits (user_id, name, template_key, is_active)
  values (
    v_uid, btrim(p_name), p_template_key,
    not exists (select 1 from public.workout_splits w where w.user_id = v_uid and w.is_active)
  )
  returning id into v_split;

  for d in select * from jsonb_array_elements(p_days) loop
    insert into public.workout_days (split_id, user_id, name, muscle_groups, position)
    values (
      v_split, v_uid, btrim(d ->> 'name'),
      coalesce(array(select jsonb_array_elements_text(d -> 'muscle_groups')), '{}')::public.muscle_group[],
      i
    )
    returning id into v_day;
    j := 0;
    for s in select jsonb_array_elements_text(coalesce(d -> 'exercises', '[]'::jsonb)) loop
      insert into public.workout_day_exercises (day_id, user_id, exercise_id, position)
      select v_day, v_uid, e.id, j
      from public.exercises e
      where e.slug = s and e.owner_id is null and e.is_active
      on conflict do nothing;
      if found then j := j + 1; end if;
    end loop;
    i := i + 1;
  end loop;
  return v_split;
end $$;

-- Make one routine the active one (the Workout page shows its days).
create function public.set_active_split(p_split uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare v_uid uuid := (select auth.uid());
begin
  if not exists (select 1 from public.workout_splits where id = p_split and user_id = v_uid) then
    raise exception 'routine not found' using errcode = 'P0002';
  end if;
  update public.workout_splits set is_active = false where user_id = v_uid and is_active and id <> p_split;
  update public.workout_splits set is_active = true where id = p_split and user_id = v_uid;
end $$;

-- Delete a routine; if it was the active one, the newest remaining routine becomes active.
create function public.delete_split(p_split uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare v_uid uuid := (select auth.uid());
begin
  delete from public.workout_splits where id = p_split and user_id = v_uid;
  if not exists (select 1 from public.workout_splits where user_id = v_uid and is_active) then
    update public.workout_splits set is_active = true
    where id = (select id from public.workout_splits where user_id = v_uid order by created_at desc limit 1);
  end if;
end $$;

-- Move a day up (-1) or down (+1) within its routine, then renumber positions 0..n-1.
create function public.move_workout_day(p_day uuid, p_dir integer)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare ids uuid[]; idx integer; tgt integer; v_split uuid;
begin
  if p_dir not in (-1, 1) then raise exception 'bad direction'; end if;
  select split_id into v_split from public.workout_days where id = p_day;
  if v_split is null then return; end if;
  select array_agg(id order by position, created_at, id) into ids from public.workout_days where split_id = v_split;
  idx := array_position(ids, p_day);
  tgt := idx + p_dir;
  if tgt < 1 or tgt > cardinality(ids) then return; end if;
  ids[idx] := ids[tgt];
  ids[tgt] := p_day;
  update public.workout_days d set position = o.ord - 1
  from unnest(ids) with ordinality as o (id, ord)
  where d.id = o.id;
end $$;

-- Move an exercise up (-1) or down (+1) within its day, then renumber positions.
create function public.move_day_exercise(p_day uuid, p_exercise uuid, p_dir integer)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare ids uuid[]; idx integer; tgt integer;
begin
  if p_dir not in (-1, 1) then raise exception 'bad direction'; end if;
  select array_agg(exercise_id order by position, created_at, exercise_id) into ids
  from public.workout_day_exercises where day_id = p_day;
  if ids is null then return; end if;
  idx := array_position(ids, p_exercise);
  if idx is null then return; end if;
  tgt := idx + p_dir;
  if tgt < 1 or tgt > cardinality(ids) then return; end if;
  ids[idx] := ids[tgt];
  ids[tgt] := p_exercise;
  update public.workout_day_exercises x set position = o.ord - 1
  from unnest(ids) with ordinality as o (id, ord)
  where x.day_id = p_day and x.exercise_id = o.id;
end $$;

-- How many eligible members a gym has. Returns ONE integer, never member rows.
-- Same eligibility as the community counter: onboarded, active, not a test account, email confirmed, not deleted.
-- Only answers for gyms the caller may see (verified, or created by the caller).
create function public.gym_member_count(target uuid)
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
      where g.id = target and (g.status = 'verified' or g.created_by = (select auth.uid()))
    );
$$;

revoke all on function public.workout_limits() from public, anon, authenticated;
revoke all on function public.create_split(text, text, jsonb) from public, anon;
revoke all on function public.set_active_split(uuid) from public, anon;
revoke all on function public.delete_split(uuid) from public, anon;
revoke all on function public.move_workout_day(uuid, integer) from public, anon;
revoke all on function public.move_day_exercise(uuid, uuid, integer) from public, anon;
revoke all on function public.gym_member_count(uuid) from public, anon;
grant execute on function public.create_split(text, text, jsonb) to authenticated;
grant execute on function public.set_active_split(uuid) to authenticated;
grant execute on function public.delete_split(uuid) to authenticated;
grant execute on function public.move_workout_day(uuid, integer) to authenticated;
grant execute on function public.move_day_exercise(uuid, uuid, integer) to authenticated;
grant execute on function public.gym_member_count(uuid) to authenticated;
