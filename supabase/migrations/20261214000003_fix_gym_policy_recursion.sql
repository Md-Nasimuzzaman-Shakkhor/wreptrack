-- WRepTrack · Migration 3 — break an RLS policy loop between gyms and gym_memberships.
--
-- Problem: gym_memberships' insert/update policies asked "does a visible gym exist?" by querying `gyms`,
-- whose select policy in turn queries `gym_memberships`. PostgreSQL rejects such a loop with
-- 42P17 "infinite recursion detected in policy", so nobody could join a gym.
--
-- Fix: ask the question through a tiny SECURITY DEFINER function. It runs without re-entering RLS, so there is
-- no loop, and it answers only "may the CALLER join this gym?" as a boolean (nothing about other users).
-- Rule it implements (same as before): a gym can be joined if it is verified, or the caller created it,
-- or the caller is already a member of it.

create function public.can_join_gym(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.gyms g
    where g.id = target
      and (
        g.status = 'verified'
        or g.created_by = (select auth.uid())
        or exists (
          select 1 from public.gym_memberships m
          where m.gym_id = g.id and m.user_id = (select auth.uid())
        )
      )
  );
$$;

revoke all on function public.can_join_gym(uuid) from public, anon;
grant execute on function public.can_join_gym(uuid) to authenticated;

drop policy memberships_insert_own on public.gym_memberships;
create policy memberships_insert_own on public.gym_memberships
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.can_join_gym(gym_id)
  );

drop policy memberships_update_own on public.gym_memberships;
create policy memberships_update_own on public.gym_memberships
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and public.can_join_gym(gym_id)
  );
