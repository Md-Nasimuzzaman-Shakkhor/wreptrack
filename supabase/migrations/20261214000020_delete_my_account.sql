-- WRepTrack · Migration 20 — let a member delete their own account (spec §22 "account deletion").
--
-- Deleting the auth user cascades (already tested in migration 13) to the profile and from there to the member's
-- workouts, records, routines, custom exercises, gym membership and friendships; a gym the member requested stays
-- (created_by becomes null). Avatar files are removed by the app first (Storage files cannot be removed safely
-- from SQL). The app also asks for the current password before calling this.
--
-- SECURITY DEFINER because ordinary members have no right to touch auth.users. It can only ever delete the CALLER:
-- the id comes from the signed-in session (auth.uid()), never from an argument.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  delete from auth.users where id = v_uid;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
