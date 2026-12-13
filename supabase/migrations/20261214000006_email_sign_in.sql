-- WRepTrack · Migration 6 — accounts are verified by EMAIL (was phone).
-- 1) Onboarding now requires a confirmed email address instead of a confirmed phone number.
-- 2) The "find me by my exact phone number" option is removed (phone is dropped from the product for now).
--    It was an unused boolean, so no real data is lost. A later migration can add it back if phone returns.

create or replace function public.complete_onboarding()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  ok boolean;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select
    u.email_confirmed_at is not null
    and coalesce(u.encrypted_password, '') <> ''
    and p.account_status = 'active'
    and p.username is not null
    and p.display_name is not null
    and exists (select 1 from public.gym_memberships m where m.user_id = uid)
  into ok
  from auth.users u
  join public.profiles p on p.id = u.id
  where u.id = uid;

  if not coalesce(ok, false) then
    raise exception 'onboarding requirements not met' using errcode = '22023';
  end if;

  update public.profiles
     set onboarding_completed_at = coalesce(onboarding_completed_at, now())
   where id = uid;
end;
$$;

alter table public.profiles drop column phone_discoverable;
