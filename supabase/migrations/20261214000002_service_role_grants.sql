-- WRepTrack · Migration 2 — give the server-only `service_role` access to our tables.
-- This Supabase project does NOT auto-grant table access to roles, so it must be explicit.
-- `service_role` is used only by server code holding the secret key (never the browser).
-- Browser roles (anon / authenticated) are unchanged: they keep only the narrow grants from migration 1.

grant select, insert, update, delete on public.profiles        to service_role;
grant select, insert, update, delete on public.gyms            to service_role;
grant select, insert, update, delete on public.gym_memberships to service_role;

-- Future tables created in `public` by migrations are readable/writable by the server role automatically.
-- (anon/authenticated are deliberately NOT included: each table grants those explicitly, per its policies.)
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to service_role;
