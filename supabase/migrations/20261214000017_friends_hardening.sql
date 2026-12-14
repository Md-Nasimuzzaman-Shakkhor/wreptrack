-- WRepTrack · Migration 17 — Phase 9 hardening (from the independent security review)
--
-- Fixes (function bodies only; no tables, columns, grants or data change — `create or replace` keeps the existing grants):
--  1. search_members: usernames keep the capitals the person typed (citext), so a search for "joh" never found "JohnDoe".
--     Both the match and the exact-match ordering now compare lower-cased text.
--  2. The 200-friends cap is now enforced for BOTH people when a request is accepted (by "ask back" or by Accept), not
--     only for the person pressing the button. Locks are taken on both people in sorted order, so two requests can
--     never deadlock each other.
--  3. "Ask back" no longer says "accepted" if the other person declined in the same instant (it checks the update hit a row).
--  4. member_profile shows a gym name and city only for a verified gym (a pending gym is visible only to its creator and members).
--  5. The discovery functions (search_members, gym_mates, member_profile) now refuse a caller who has not finished
--     onboarding or is suspended; before, only the writing functions checked that.

-- ───────────────────────── 1 + 5: search ─────────────────────────
create or replace function public.search_members(p_query text)
returns table (
  out_id uuid, out_username text, out_display_name text, out_avatar_path text, out_wrepcheck_id text, out_relation text
)
language sql stable security definer set search_path = ''
as $$
  with q as (select lower(btrim(coalesce(p_query, ''))) as t)
  select p.id, p.username::text, p.display_name, p.avatar_path, p.wrepcheck_id, public.relation_to(p.id)
  from public.profiles p, q
  where (select auth.uid()) is not null
    and exists (select 1 from public.profiles me
                where me.id = (select auth.uid()) and me.onboarding_completed_at is not null and me.account_status = 'active')
    and p.id <> (select auth.uid())
    and p.onboarding_completed_at is not null
    and p.account_status = 'active'
    and char_length(q.t) between 3 and 40
    and ( lower(p.username::text) like replace(replace(replace(q.t, '\', '\\'), '%', '\%'), '_', '\_') || '%' escape '\'
          or upper(p.wrepcheck_id) = upper(q.t) )
  order by (lower(p.username::text) = q.t) desc, lower(p.username::text)
  limit 10
$$;

-- ───────────────────────── 5: gym mates ─────────────────────────
create or replace function public.gym_mates()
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
    and exists (select 1 from public.profiles self
                where self.id = me.user_id and self.onboarding_completed_at is not null and self.account_status = 'active')
    and p.gym_discoverable
    and p.onboarding_completed_at is not null
    and p.account_status = 'active'
  order by p.display_name, p.username::text
  limit 30
$$;

-- ───────────────────────── 4 + 5: one person's page ─────────────────────────
create or replace function public.member_profile(p_user uuid)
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
         case when public.can_view(p.id, p.profile_visibility) and g.status = 'verified' then g.name end,
         case when public.can_view(p.id, p.profile_visibility) and g.status = 'verified' then g.city end,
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
    and exists (select 1 from public.profiles me
                where me.id = (select auth.uid()) and me.onboarding_completed_at is not null and me.account_status = 'active')
    and p.id = p_user
    and p.onboarding_completed_at is not null
    and p.account_status = 'active'
$$;

-- ───────────────────────── 2 + 3: requests ─────────────────────────
create or replace function public.send_friend_request(p_user uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_row public.friendships;
  v_a uuid;
  v_b uuid;
  v_n integer;
begin
  if v_me is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_user is null or p_user = v_me then return 'invalid'; end if;

  -- both people's locks, always smaller id first (no deadlock), then the pair
  v_a := least(v_me, p_user);
  v_b := greatest(v_me, p_user);
  perform pg_advisory_xact_lock(hashtextextended('friendcap:' || v_a::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('friendcap:' || v_b::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('friendpair:' || v_a::text || v_b::text, 0));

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
    -- they had already asked me: asking back means yes, but only if neither of us is at the friend limit
    if (select count(*) from public.friendships f
         where f.status = 'accepted' and (f.requester_id = v_me or f.addressee_id = v_me)) >= 200
       or (select count(*) from public.friendships f
            where f.status = 'accepted' and (f.requester_id = p_user or f.addressee_id = p_user)) >= 200 then
      return 'limit';
    end if;
    update public.friendships set status = 'accepted', responded_at = now()
     where id = v_row.id and status = 'pending';
    get diagnostics v_n = row_count;
    if v_n = 0 then return 'not_found'; end if;   -- they withdrew or declined in the same instant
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

create or replace function public.respond_friend_request(p_request uuid, p_accept boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_row public.friendships;
  v_req uuid;
  v_a uuid;
  v_b uuid;
begin
  if v_me is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_request is null or p_accept is null then return 'invalid'; end if;

  -- who asked? (only a request addressed to me can be answered)
  select f.requester_id into v_req from public.friendships f
   where f.id = p_request and f.addressee_id = v_me and f.status = 'pending';
  if v_req is null then return 'not_found'; end if;

  v_a := least(v_me, v_req);
  v_b := greatest(v_me, v_req);
  perform pg_advisory_xact_lock(hashtextextended('friendcap:' || v_a::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('friendcap:' || v_b::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('friendpair:' || v_a::text || v_b::text, 0));

  select * into v_row from public.friendships f
   where f.id = p_request and f.addressee_id = v_me and f.status = 'pending'
   for update;
  if not found then return 'not_found'; end if;

  if not p_accept then
    delete from public.friendships where id = v_row.id;
    return 'declined';
  end if;
  if (select count(*) from public.friendships f
       where f.status = 'accepted' and (f.requester_id = v_me or f.addressee_id = v_me)) >= 200
     or (select count(*) from public.friendships f
          where f.status = 'accepted' and (f.requester_id = v_req or f.addressee_id = v_req)) >= 200 then
    return 'limit';
  end if;
  update public.friendships set status = 'accepted', responded_at = now() where id = v_row.id;
  return 'accepted';
end
$$;
