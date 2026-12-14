-- WRepTrack · Migration 18 — Phase 11 security hardening (from the independent audit; each item was reproduced first)
--
--   1. Gym creators are no longer readable by other members (gyms.created_by leaked who created a verified gym).
--   2. Avatar files: the DATABASE now enforces "<own user id>/<uuid>.(webp|jpg|png)" and at most 10 files per person,
--      so calling Storage directly cannot skip the app's checks or pile up unlimited files.
--   3. Gym free-text columns get length limits.
--   4. Indexes so people search is not a full table scan.
--   5. create_split bounds its loops (a huge JSON body could otherwise cause unbounded work).
--   6. A trigger helper no longer carries a needless EXECUTE grant for anonymous visitors.
-- No tables or rows are removed. Existing data was checked first: all 4 stored avatar paths already match.

-- 1 ─ gyms: expose only the columns members need; created_by stays usable inside the row-level-security policies
revoke select on public.gyms from authenticated;
grant select (id, name, area, city, location_text, description, logo_path, status, created_at)
  on public.gyms to authenticated;

-- 3 ─ gyms: free text limits (the app already limits area to 60 and location to 160; description is not writable by the app)
alter table public.gyms
  add constraint gyms_area_len check (area is null or char_length(area) <= 80),
  add constraint gyms_location_len check (location_text is null or char_length(location_text) <= 200),
  add constraint gyms_description_len check (description is null or char_length(description) <= 500);

-- 2 ─ avatars
drop policy avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ ('^' || (select auth.uid())::text
                || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$')
    and (select count(*) from storage.objects o
          where o.bucket_id = 'avatars'
            and (storage.foldername(o.name))[1] = (select auth.uid())::text) < 10
  );

alter table public.profiles drop constraint profiles_avatar_own_path;
alter table public.profiles add constraint profiles_avatar_own_path
  check (avatar_path is null
         or avatar_path ~ ('^' || id::text
                           || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$'));

-- 4 ─ search_members matches lower(username) by prefix and upper(wrepcheck_id) exactly
create index profiles_username_lower_idx on public.profiles (lower(username::text) text_pattern_ops);
create index profiles_wrepcheck_upper_idx on public.profiles (upper(wrepcheck_id));

-- 6 ─ trigger helper: nobody needs to call it, so nobody holds EXECUTE
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

-- 5 ─ create_split: same behaviour as before, with bounds (at most 30 days, 60 exercises per day, 6 muscle groups)
create or replace function public.create_split(p_name text, p_template_key text, p_days jsonb)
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
  if jsonb_array_length(p_days) > 30 then
    raise exception 'too many days' using errcode = '54000';
  end if;

  insert into public.workout_splits (user_id, name, template_key, is_active)
  values (
    v_uid, btrim(p_name), p_template_key,
    not exists (select 1 from public.workout_splits w where w.user_id = v_uid and w.is_active)
  )
  returning id into v_split;

  for d in select * from jsonb_array_elements(p_days) loop
    if jsonb_array_length(coalesce(d -> 'exercises', '[]'::jsonb)) > 60
       or jsonb_array_length(coalesce(d -> 'muscle_groups', '[]'::jsonb)) > 6 then
      raise exception 'too many items in a day' using errcode = '54000';
    end if;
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
