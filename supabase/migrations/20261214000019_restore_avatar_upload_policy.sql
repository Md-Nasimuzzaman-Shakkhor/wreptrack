-- WRepTrack · Migration 19 — put the avatar upload rule back to the one that works.
--
-- Migration 18 tightened the avatar INSERT policy (strict file name + at most 10 files). The audit's own legitimate
-- upload then failed ("The database schema is invalid or incompatible"), so signed-in users could not upload an avatar
-- at all. This restores the original rule from migration 1 (own folder only). The stricter file-name / quota rule is
-- NOT re-added blindly: it needs a scratch Supabase project to test safely, and is tracked in docs/SECURITY_NOTES.md.
-- Everything else from migration 18 (gym creator privacy, profiles.avatar_path pattern, text limits, indexes,
-- create_split bounds) is unaffected and was verified.

drop policy avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
