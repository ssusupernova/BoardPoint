
-- BOARDPOINT: Profile cover photo and renter contact number persistence.
--
-- STATUS: Manually applied through Supabase SQL Editor on December 10, 2026.
-- Database schema, permissions, and deployed function definitions verified.
--
-- DO NOT re-run automatically against the current Supabase project.
-- Existing authentication trigger, RLS policies, and storage policies preserved.

BEGIN;

-- =====================================================
-- 1. PROFILE COVER PHOTO COLUMN
-- =====================================================

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS cover_photo_path TEXT;

-- =====================================================
-- 2. COLUMN-SPECIFIC UPDATE PERMISSION
-- =====================================================

GRANT UPDATE (cover_photo_path)
ON public.profiles
TO authenticated;

-- =====================================================
-- 3. DEPLOYED REGISTRATION FUNCTION
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_username text := NULLIF(
        LOWER(TRIM(NEW.raw_user_meta_data->>'username')),
        ''
    );

    v_full_name text := COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
        NULLIF(SPLIT_PART(NEW.email, '@', 1), ''),
        'BoardPoint user'
    );

    v_role public.app_role := CASE
        WHEN NEW.raw_user_meta_data->>'role' = 'landlord'
        THEN 'landlord'::public.app_role
        ELSE 'renter'::public.app_role
    END;

    v_phone text := NULLIF(
        TRIM(NEW.raw_user_meta_data->>'phone'),
        ''
    );

    v_contact_name text := NULLIF(
        TRIM(NEW.raw_user_meta_data->>'emergency_contact_name'),
        ''
    );

    v_contact_phone text := NULLIF(
        TRIM(NEW.raw_user_meta_data->>'emergency_contact_phone'),
        ''
    );

    v_contact_relationship text := NULLIF(
        TRIM(NEW.raw_user_meta_data->>'emergency_contact_relationship'),
        ''
    );

BEGIN

    -- Preserve existing username validation.
    IF v_username IS NOT NULL AND (
        v_username !~ '^[a-z0-9._-]{3,30}$'
        OR EXISTS (
            SELECT 1
            FROM public.profiles
            WHERE LOWER(username) = v_username
        )
    ) THEN
        v_username := NULL;
    END IF;

    INSERT INTO public.profiles (
        id,
        full_name,
        username,
        role,
        phone,
        emergency_contact_name,
        emergency_contact_phone,
        emergency_contact_relationship
    )
    VALUES (
        NEW.id,
        v_full_name,
        v_username,
        v_role,
        CASE WHEN v_role = 'renter'
            THEN v_phone END,
        CASE WHEN v_role = 'renter'
            THEN v_contact_name END,
        CASE WHEN v_role = 'renter'
            THEN v_contact_phone END,
        CASE WHEN v_role = 'renter'
            THEN v_contact_relationship END
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;

EXCEPTION WHEN unique_violation THEN

    -- Preserve defensive duplicate-username handling.
    INSERT INTO public.profiles (
        id,
        full_name,
        role,
        phone,
        emergency_contact_name,
        emergency_contact_phone,
        emergency_contact_relationship
    )
    VALUES (
        NEW.id,
        v_full_name,
        v_role,
        CASE WHEN v_role = 'renter'
            THEN v_phone END,
        CASE WHEN v_role = 'renter'
            THEN v_contact_name END,
        CASE WHEN v_role = 'renter'
            THEN v_contact_phone END,
        CASE WHEN v_role = 'renter'
            THEN v_contact_relationship END
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;

END;
$function$;

-- =====================================================
-- 4. DEPLOYED PROFILE RECOVERY FUNCTION
-- =====================================================

CREATE OR REPLACE FUNCTION public.ensure_my_profile()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid := auth.uid();
    v_username text;
    v_full_name text;
    v_phone text;
    v_contact_name text;
    v_contact_phone text;
    v_contact_relationship text;

BEGIN

    -- Preserve authentication requirement.
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.';
    END IF;

    -- Never overwrite an existing profile.
    IF EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_user_id
    ) THEN
        RETURN;
    END IF;

    SELECT
        NULLIF(
            LOWER(TRIM(u.raw_user_meta_data->>'username')),
            ''
        ),
        COALESCE(
            NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''),
            NULLIF(TRIM(u.raw_user_meta_data->>'name'), ''),
            NULLIF(SPLIT_PART(COALESCE(u.email, ''), '@', 1), ''),
            'BoardPoint user'
        ),
        NULLIF(
            TRIM(u.raw_user_meta_data->>'phone'),
            ''
        ),
        NULLIF(
            TRIM(u.raw_user_meta_data->>'emergency_contact_name'),
            ''
        ),
        NULLIF(
            TRIM(u.raw_user_meta_data->>'emergency_contact_phone'),
            ''
        ),
        NULLIF(
            TRIM(u.raw_user_meta_data->>'emergency_contact_relationship'),
            ''
        )

    INTO
        v_username,
        v_full_name,
        v_phone,
        v_contact_name,
        v_contact_phone,
        v_contact_relationship

    FROM auth.users u

    WHERE u.id = v_user_id
      AND u.raw_user_meta_data->>'role' = 'renter'
      AND u.email_confirmed_at IS NOT NULL;

    -- Preserve confirmed-renter-only recovery.
    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Account requires manual profile recovery.';
    END IF;

    -- Validate username format and availability.
    IF v_username IS NOT NULL AND (
        v_username !~ '^[a-z0-9._-]{3,30}$'
        OR EXISTS (
            SELECT 1
            FROM public.profiles
            WHERE LOWER(username) = v_username
        )
    ) THEN
        v_username := NULL;
    END IF;

    BEGIN

        INSERT INTO public.profiles (
            id,
            full_name,
            username,
            role,
            account_status,
            phone,
            emergency_contact_name,
            emergency_contact_phone,
            emergency_contact_relationship
        )
        VALUES (
            v_user_id,
            v_full_name,
            v_username,
            'renter'::public.app_role,
            'active',
            v_phone,
            v_contact_name,
            v_contact_phone,
            v_contact_relationship
        )
        ON CONFLICT (id) DO NOTHING;

    EXCEPTION WHEN unique_violation THEN

        INSERT INTO public.profiles (
            id,
            full_name,
            role,
            account_status,
            phone,
            emergency_contact_name,
            emergency_contact_phone,
            emergency_contact_relationship
        )
        VALUES (
            v_user_id,
            v_full_name,
            'renter'::public.app_role,
            'active',
            v_phone,
            v_contact_name,
            v_contact_phone,
            v_contact_relationship
        )
        ON CONFLICT (id) DO NOTHING;

    END;

END;
$function$;

-- =====================================================
-- 5. RESTRICT PROFILE RECOVERY FUNCTION ACCESS
-- =====================================================

REVOKE ALL
ON FUNCTION public.ensure_my_profile()
FROM PUBLIC, anon;

GRANT EXECUTE
ON FUNCTION public.ensure_my_profile()
TO authenticated;

-- =====================================================
-- 6. VERIFY PROFILE RLS IS ENABLED
-- =====================================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_class c
        JOIN pg_catalog.pg_namespace n
            ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relname = 'profiles'
          AND c.relrowsecurity = true
    ) THEN
        RAISE EXCEPTION 'Profile RLS must be enabled.';
    END IF;
END;
$$;

-- Existing on_auth_user_created trigger remains unchanged.
-- Existing profile RLS policies remain unchanged.
-- Existing profile-avatars storage policies remain unchanged.
-- No existing profile records are overwritten.

COMMIT;
