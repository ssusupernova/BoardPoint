-- Profile cover photo column + renter signup/recovery phone persistence.
--
-- STATUS: Applied manually in Supabase SQL Editor (verified by project owner).
-- DO NOT re-run automatically.
--
-- Verified after apply:
-- - profiles.cover_photo_path exists (nullable text)
-- - profiles.phone/avatar_path exist
-- - cover_update_allowed=true; role/account_status update denied
-- - signup_phone_updated=true; recovery_phone_updated=true
-- - on_auth_user_created trigger remains enabled/unchanged
-- - existing RLS and private profile-avatars storage policies unchanged
--
-- IMPORTANT: The deployed handle_new_user() and ensure_my_profile() definitions
-- were corrected manually to preserve required safeguards (username regex
-- ^[a-z0-9._-]{3,30}$, case-insensitive duplicate handling, SECURITY DEFINER with
-- empty search_path, no overwrite of existing profiles, confirmed-renter-only
-- recovery + email confirmation requirement, restricted execute permissions,
-- renter/landlord behavior preserved, phone + emergency contact persistence).
--
-- The exact deployed function SQL was NOT retrieved into this workspace (no
-- read-only DB connection/credentials available here). Do not guess or
-- reconstruct function bodies. To fully synchronize this file, paste the
-- deployed SQL definitions for public.handle_new_user() and
-- public.ensure_my_profile() from Supabase (SQL Editor / pg_get_functiondef)
-- below, keeping the safeguards above intact.

-- 1) Cover photo column (additive, nullable).
alter table public.profiles
  add column if not exists cover_photo_path text;

-- 2) Allow authenticated users to update only their own cover_photo_path (RLS enforces row ownership).
-- Existing update grants preserved; only cover_photo_path added.
grant update (
  full_name,
  username,
  phone,
  emergency_contact,
  emergency_contact_name,
  emergency_contact_phone,
  emergency_contact_relationship,
  avatar_path,
  cover_photo_path
) on public.profiles to authenticated;

-- 3) DEPLOYED FUNCTION DEFINITIONS REQUIRED (do not guess).
-- handle_new_user(): <paste deployed definition here>
-- ensure_my_profile(): <paste deployed definition here>
