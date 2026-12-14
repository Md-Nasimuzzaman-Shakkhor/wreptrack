-- WRepTrack · Migration 16 — Phase 9: friends, feed, comparison and leaderboard.
--
-- Plain-language summary
--   * `friendships`: one row per pair of people (pending or accepted). You can READ rows you are part of;
--     nobody can write to the table directly. Every change goes through a small function that checks the rules.
--   * Reading another person's data NEVER happens through table policies. It happens only through narrow
--     SECURITY DEFINER functions below, and each one checks that person's privacy choice (profile, activity,
--     weights, charts) before returning anything. Workout and record tables stay owner-only.
--   * Nothing here ever returns an email address.
--   * Internal helpers (are_friends, can_view, relation_to) are NOT callable from the app, so nobody can use them
--     to probe who is friends with whom.
--   * Guard rails: at most 200 friends and 30 unanswered outgoing requests per person.

create type public.friendship_status as enum ('pending', 'accepted');

create table public.friendships (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status       public.friendship_status not null default 'pending',
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id),
  check ((status = 'accepted') = (responded_at is not null))
);
-- one relationship per pair, whichever way round
create unique index friendships_pair_idx
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on public.friendships (addressee_id, status);
create index friendships_requester_idx on public.friendships (requester_id, status);

alter table public.friendships enable row level security;
create policy friendships_select_own on public.friendships
  for select to authenticated
  using (requester_id = (select auth.uid()) or addressee_id = (select auth.uid()));
revoke all on public.friendships from anon, authenticated;
grant select on public.friendships to authenticated;   -- no insert / update / delete: functions only

-- ───────────────────────── internal helpers (not callable from the app) ─────────────────────────

create function public.are_friends(p_a uuid, p_b uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = p_a and f.addressee_id = p_b) or (f.requester_id = p_b and f.addressee_id = p_a))
  )
$$;

-- May the signed-in user see something of `owner` that the owner shared at `level`?
create function public.can_view(p_owner uuid, p_level public.visibility_level)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select (select auth.uid()) is not null
     and ( p_owner = (select auth.uid())
           or p_level = 'public'
           or (p_level = 'friends' and public.are_friends(p_owner, (select auth.uid()))) )
$$;

-- 'friends' | 'sent' (I asked them) | 'received' (they asked me) | 'none'
create function public.relation_to(p_other uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select case when f.status = 'accepted' then 'friends'
                when f.requester_id = (select auth.uid()) then 'sent'
                else 'received' end
    from public.friendships f
    where (f.requester_id = (select auth.uid()) and f.addressee_id = p_other)
       or (f.addressee_id = (select auth.uid()) and f.requester_id = p_other)
    limit 1
  ), 'none')
$$;

revoke all on function public.are_friends(uuid, uuid) from public, anon, authenticated;
revoke all on function public.can_view(uuid, public.visibility_level) from public, anon, authenticated;
revoke all on function public.relation_to(uuid) from public, anon, authenticated;

-- ───────────────────────── requests (the only way to change friendships) ─────────────────────────

create function public.send_friend_request(p_user uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_row public.friendships;
begin
  if v_me is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_user is null or p_user = v_me then return 'invalid'; end if;

  perform pg_advisory_xact_lock(hashtextextended('friendcap:' || v_me::text, 0));
  perform pg_advisory_xact_lock(hashtextextended(
    'friendpair:' || least(v_me, p_user)::text || greatest(v_me, p_user)::text, 0));

  if not exists (select 1 from public.profiles
                 where id = v_me and onboarding_completed_at is not null and account_status = 'active') then
    return 'not_allowed';
  end if;
  if not exists (select 1 from public.profiles
                 where id = p_user and onboarding_completed_at is not null and account_status = 'active') then
    return 'not_found';
  end if;

  select * into v_row from public.friendships f
   where (f.requester_id = v_me and f.addressee_id = p_user) or (f.requester_id = p_user and f.addressee_id = v_me);
  if found then
    if v_row.status = 'accepted' then return 'already_friends'; end if;
    if v_row.requester_id = v_me then return 'already_sent'; end if;
    -- they had already asked me: asking back means yes
    update public.friendships set status = 'accepted', responded_at = now() where id = v_row.id;
    return 'accepted';
  end if;

  if (select count(*) from public.friendships f
       where f.status = 'accepted' and (f.requester_id = v_me or f.addressee_id = v_me)) >= 200 then
    return 'limit';
  end if;
  if (select count(*) from public.friendships f where f.status = 'pending' and f.requester_id = v_me) >= 30 then
    return 'limit';
  end if;

  insert into public.friendships (requester_id, addressee_id) values (v_me, p_user);
  return 'sent';
end
$$;

-- Only the person who was asked can answer. Accept keeps the row; decline deletes it (nobody is told).
create function public.respond_friend_request(p_request uuid, p_accept boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_row public.friendships;
begin
  if v_me is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_request is null or p_accept is null then return 'invalid'; end if;

  perform pg_advisory_xact_lock(hashtextextended('friendcap:' || v_me::text, 0));

  select * into v_row from public.friendships f
   where f.id = p_request and f.addressee_id = v_me and f.status = 'pending'
   for update;
  if not found then return 'not_found'; end if;

  if not p_accept then
    delete from public.friendships where id = v_row.id;
    return 'declined';
  end if;
  if (select count(*) from public.friendships f
       where f.status = 'accepted' and (f.requester_id = v_me or f.addressee_id = v_me)) >= 200 then
    return 'limit';
  end if;
  update public.friendships set status = 'accepted', responded_at = now() where id = v_row.id;
  return 'accepted';
end
$$;

-- Cancel a request I sent, or stop being friends. Either person may do it.
create function public.remove_friendship(p_other uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_n integer;
begin
  if v_me is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_other is null then return false; end if;
  delete from public.friendships f
   where (f.requester_id = v_me and f.addressee_id = p_other) or (f.requester_id = p_other and f.addressee_id = v_me);
  get diagnostics v_n = row_count;
  return v_n > 0;
end
$$;

-- ───────────────────────── discovery ─────────────────────────

-- Search by username (start of it, at least 3 characters) or by exact WRepCheck ID. Returns a small card only.
create function public.search_members(p_query text)
returns table (
  out_id uuid, out_username text, out_display_name text, out_avatar_path text, out_wrepcheck_id text, out_relation text
)
language sql stable security definer set search_path = ''
as $$
  with q as (select lower(btrim(coalesce(p_query, ''))) as t)
  select p.id, p.username::text, p.display_name, p.avatar_path, p.wrepcheck_id, public.relation_to(p.id)
  from public.profiles p, q
  where (select auth.uid()) is not null
    and p.id <> (select auth.uid())
    and p.onboarding_completed_at is not null
    and p.account_status = 'active'
    and char_length(q.t) between 3 and 40
    and ( p.username::text like replace(replace(replace(q.t, '\', '\\'), '%', '\%'), '_', '\_') || '%' escape '\'
          or upper(p.wrepcheck_id) = upper(q.t) )
  order by (p.username::text = q.t) desc, p.username::text
  limit 10
$$;

-- People at MY gym who chose "let members of my gym find me".
create function public.gym_mates()
returns table (
  out_id uuid, out_username text, out_display_name text, out_avatar_path text, out_wrepcheck_id text, out_relation text
)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.username::text, p.display_name, p.avatar_path, p.wrepcheck_id, public.relation_to(p.id)
  from public.gym_memberships me
  join public.gym_memberships gm on gm.gym_id = me.gym_id and gm.user_id <> me.user_id
  join public.profiles p on p.id = gm.user_id
  where me.user_id = (select auth.uid())
    and p.gym_discoverable
    and p.onboarding_completed_at is not null
    and p.account_status = 'active'
  order by p.display_name, p.username::text
  limit 30
$$;

-- My friends, and requests in both directions.
create function public.friends_overview()
returns table (
  out_other_id uuid, out_username text, out_display_name text, out_avatar_path text, out_wrepcheck_id text,
  out_state text,          -- 'friend' | 'incoming' | 'outgoing'
  out_request_id uuid, out_since timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.username::text, p.display_name, p.avatar_path, p.wrepcheck_id,
         case when f.status = 'accepted' then 'friend'
              when f.addressee_id = (select auth.uid()) then 'incoming' else 'outgoing' end,
         f.id, coalesce(f.responded_at, f.created_at)
  from public.friendships f
  join public.profiles p on p.id = case when f.requester_id = (select auth.uid()) then f.addressee_id else f.requester_id end
  where (select auth.uid()) is not null
    and (f.requester_id = (select auth.uid()) or f.addressee_id = (select auth.uid()))
    and p.onboarding_completed_at is not null
    and p.account_status = 'active'
  order by (f.status = 'accepted'), f.created_at desc, p.display_name
  limit 300
$$;

-- ───────────────────────── one person's page ─────────────────────────

-- Card + relationship always; every other field only if THEY chose to share it with me.
create function public.member_profile(p_user uuid)
returns table (
  out_id uuid, out_username text, out_display_name text, out_avatar_path text, out_wrepcheck_id text,
  out_relation text,
  out_profile_visible boolean, out_gym_name text, out_gym_city text, out_joined timestamptz, out_weekly_target integer,
  out_activity_visible boolean, out_workouts_30d integer, out_last_workout date,
  out_weights_visible boolean, out_charts_visible boolean
)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.username::text, p.display_name, p.avatar_path, p.wrepcheck_id,
         case when p.id = (select auth.uid()) then 'self' else public.relation_to(p.id) end,
         public.can_view(p.id, p.profile_visibility),
         case when public.can_view(p.id, p.profile_visibility) then g.name end,
         case when public.can_view(p.id, p.profile_visibility) then g.city end,
         case when public.can_view(p.id, p.profile_visibility) then p.created_at end,
         case when public.can_view(p.id, p.profile_visibility) then p.weekly_target::integer end,
         public.can_view(p.id, p.activity_visibility),
         case when public.can_view(p.id, p.activity_visibility) then
           (select count(*)::integer from public.workout_sessions s
             where s.user_id = p.id and s.status = 'completed' and s.session_date >= current_date - 29) end,
         case when public.can_view(p.id, p.activity_visibility) then
           (select max(s.session_date) from public.workout_sessions s
             where s.user_id = p.id and s.status = 'completed') end,
         public.can_view(p.id, p.weights_visibility),
         public.can_view(p.id, p.charts_visibility) and public.can_view(p.id, p.weights_visibility)
  from public.profiles p
  left join public.gym_memberships gm on gm.user_id = p.id
  left join public.gyms g on g.id = gm.gym_id
  where (select auth.uid()) is not null
    and p.id = p_user
    and p.onboarding_completed_at is not null
    and p.account_status = 'active'
$$;

-- ───────────────────────── feed and leaderboard ─────────────────────────

-- Completed workouts of my friends who share their activity (friends or everyone). No weights, no ids of sessions.
create function public.friend_feed(p_since date)
returns table (
  out_user_id uuid, out_username text, out_display_name text, out_avatar_path text,
  out_session_date date, out_title text, out_exercises integer, out_completed_at timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.username::text, p.display_name, p.avatar_path, s.session_date, s.title,
         (select count(*)::integer from public.exercise_records r where r.session_id = s.id),
         s.completed_at
  from public.friendships f
  join public.profiles p on p.id = case when f.requester_id = (select auth.uid()) then f.addressee_id else f.requester_id end
  join public.workout_sessions s on s.user_id = p.id and s.status = 'completed'
  where (select auth.uid()) is not null
    and f.status = 'accepted'
    and (f.requester_id = (select auth.uid()) or f.addressee_id = (select auth.uid()))
    and p.activity_visibility in ('friends', 'public')
    and p.onboarding_completed_at is not null
    and p.account_status = 'active'
    and s.session_date >= greatest(coalesce(p_since, current_date - 6), current_date - 30)
  order by s.session_date desc, s.completed_at desc
  limit 50
$$;

-- Me + friends who share their activity: completed workouts in the Monday–Sunday week starting p_week_start,
-- and each person's weekly target. The percentage and the ranking are worked out in the app (never by weight).
create function public.weekly_leaderboard(p_week_start date)
returns table (
  out_user_id uuid, out_username text, out_display_name text, out_avatar_path text,
  out_is_me boolean, out_completed integer, out_target integer
)
language sql stable security definer set search_path = ''
as $$
  with people as (
    select p.id, p.username, p.display_name, p.avatar_path, p.weekly_target
    from public.profiles p
    where p.id = (select auth.uid())
    union
    select p.id, p.username, p.display_name, p.avatar_path, p.weekly_target
    from public.friendships f
    join public.profiles p on p.id = case when f.requester_id = (select auth.uid()) then f.addressee_id else f.requester_id end
    where f.status = 'accepted'
      and (f.requester_id = (select auth.uid()) or f.addressee_id = (select auth.uid()))
      and p.activity_visibility in ('friends', 'public')
      and p.onboarding_completed_at is not null
      and p.account_status = 'active'
  )
  select pe.id, pe.username::text, pe.display_name, pe.avatar_path, pe.id = (select auth.uid()),
         (select count(*)::integer from public.workout_sessions s
           where s.user_id = pe.id and s.status = 'completed'
             and s.session_date >= p_week_start and s.session_date <= p_week_start + 6),
         pe.weekly_target::integer
  from people pe
  where (select auth.uid()) is not null and p_week_start is not null
  order by pe.username::text
  limit 201
$$;

-- ───────────────────────── comparing one exercise ─────────────────────────

-- Shared exercises that BOTH of us have in completed workouts, if they share their weights with me.
create function public.common_exercises(p_friend uuid)
returns table (out_id uuid, out_slug text, out_name text, out_muscle public.muscle_group, out_art text)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or p_friend is null or p_friend = v_me then return; end if;
  if not exists (select 1 from public.profiles p
                 where p.id = p_friend and p.onboarding_completed_at is not null and p.account_status = 'active'
                   and public.can_view(p.id, p.weights_visibility)) then
    return;
  end if;
  return query
    select e.id, e.slug, e.name, e.muscle_group, e.illustration_path
    from public.exercises e
    where e.owner_id is null and e.is_active
      and exists (select 1 from public.exercise_records r join public.workout_sessions s on s.id = r.session_id
                  where r.exercise_id = e.id and s.user_id = v_me and s.status = 'completed')
      and exists (select 1 from public.exercise_records r join public.workout_sessions s on s.id = r.session_id
                  where r.exercise_id = e.id and s.user_id = p_friend and s.status = 'completed')
    order by e.name
    limit 100;
end
$$;

-- Best and latest weight of one SHARED exercise for me and (if they share weights with me) for them.
create function public.compare_exercise(p_friend uuid, p_exercise uuid)
returns table (
  out_who text,            -- 'me' | 'friend'
  out_times integer,
  out_best_weight numeric, out_best_unit public.weight_unit, out_best_kg numeric,
  out_latest_weight numeric, out_latest_unit public.weight_unit, out_latest_kg numeric, out_latest_date date
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_friend_ok boolean := false;
begin
  if v_me is null or p_exercise is null then return; end if;
  if p_friend is not null and p_friend <> v_me then
    select exists (select 1 from public.profiles p
                   where p.id = p_friend and p.onboarding_completed_at is not null and p.account_status = 'active'
                     and public.can_view(p.id, p.weights_visibility))
      into v_friend_ok;
  end if;
  return query
    with recs as (
      select s.user_id, s.session_date, s.started_at, r.weight, r.unit, r.weight_kg, e.tracking_convention
      from public.exercise_records r
      join public.workout_sessions s on s.id = r.session_id
      join public.exercises e on e.id = r.exercise_id
      where r.exercise_id = p_exercise and e.owner_id is null and s.status = 'completed'
        and (s.user_id = v_me or (v_friend_ok and s.user_id = p_friend))
    ), cnt as (
      select user_id, count(*)::integer as n from recs group by user_id
    ), best as (
      select distinct on (user_id) user_id, weight, unit, weight_kg from recs
      order by user_id, case when tracking_convention = 'assistance' then weight_kg else -weight_kg end, session_date desc
    ), latest as (
      select distinct on (user_id) user_id, weight, unit, weight_kg, session_date from recs
      order by user_id, session_date desc, started_at desc
    )
    select case when c.user_id = v_me then 'me' else 'friend' end,
           c.n, b.weight, b.unit, b.weight_kg, l.weight, l.unit, l.weight_kg, l.session_date
    from cnt c join best b on b.user_id = c.user_id join latest l on l.user_id = c.user_id;
end
$$;

-- A friend's history points for one SHARED exercise, only if they share BOTH charts and weights with me.
create function public.friend_exercise_history(p_friend uuid, p_exercise uuid)
returns table (out_date date, out_weight numeric, out_unit public.weight_unit, out_weight_kg numeric)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or p_friend is null or p_exercise is null or p_friend = v_me then return; end if;
  if not exists (select 1 from public.profiles p
                 where p.id = p_friend and p.onboarding_completed_at is not null and p.account_status = 'active'
                   and public.can_view(p.id, p.charts_visibility) and public.can_view(p.id, p.weights_visibility)) then
    return;
  end if;
  return query
    select s.session_date, r.weight, r.unit, r.weight_kg
    from public.exercise_records r
    join public.workout_sessions s on s.id = r.session_id
    join public.exercises e on e.id = r.exercise_id
    where r.exercise_id = p_exercise and e.owner_id is null
      and s.user_id = p_friend and s.status = 'completed'
    order by s.session_date, s.started_at
    limit 400;
end
$$;

-- ───────────────────────── who may call what ─────────────────────────
revoke all on function public.send_friend_request(uuid)             from public, anon;
revoke all on function public.respond_friend_request(uuid, boolean) from public, anon;
revoke all on function public.remove_friendship(uuid)               from public, anon;
revoke all on function public.search_members(text)                  from public, anon;
revoke all on function public.gym_mates()                           from public, anon;
revoke all on function public.friends_overview()                    from public, anon;
revoke all on function public.member_profile(uuid)                  from public, anon;
revoke all on function public.friend_feed(date)                     from public, anon;
revoke all on function public.weekly_leaderboard(date)              from public, anon;
revoke all on function public.common_exercises(uuid)                from public, anon;
revoke all on function public.compare_exercise(uuid, uuid)          from public, anon;
revoke all on function public.friend_exercise_history(uuid, uuid)   from public, anon;

grant execute on function public.send_friend_request(uuid)             to authenticated;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;
grant execute on function public.remove_friendship(uuid)               to authenticated;
grant execute on function public.search_members(text)                  to authenticated;
grant execute on function public.gym_mates()                           to authenticated;
grant execute on function public.friends_overview()                    to authenticated;
grant execute on function public.member_profile(uuid)                  to authenticated;
grant execute on function public.friend_feed(date)                     to authenticated;
grant execute on function public.weekly_leaderboard(date)              to authenticated;
grant execute on function public.common_exercises(uuid)                to authenticated;
grant execute on function public.compare_exercise(uuid, uuid)          to authenticated;
grant execute on function public.friend_exercise_history(uuid, uuid)   to authenticated;
