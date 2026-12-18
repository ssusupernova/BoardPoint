-- REVIEW REQUIRED. Do NOT run without explicit approval.
-- Purpose: enable independent renter profile cover photos.
-- Reuses existing private bucket `profile-avatars` and existing owner-scoped
-- storage policies (<uid>/...). No new bucket, table, RLS, or trigger.

alter table public.profiles
  add column if not exists cover_photo_path text;

grant update (cover_photo_path) on public.profiles to authenticated;

-- Rollback (manual, only if needed):
-- alter table public.profiles drop column if exists cover_photo_path;
-- revoke update (cover_photo_path) on public.profiles from authenticated;
