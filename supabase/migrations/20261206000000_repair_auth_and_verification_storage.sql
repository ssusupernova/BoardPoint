-- BoardPoint: targeted repair for the hosted project.
--
-- Context: the hosted database has `20261115012000_base_schema.sql` applied
-- (plus a manually created `property-media` bucket), but the later auth,
-- verification-storage, and workspace migrations are missing. This file adds
-- only the objects needed to fix:
--   * HTTP 404 / CORS failure for the `username-auth` Edge Function;
--   * HTTP 404 for `rpc/username_available`;
--   * HTTP 400 when uploading verification JPG/PNG/WebP documents.
--
-- It is additive and idempotent. It does not drop or rewrite existing table
-- RLS, and it does not touch `property-media`. Review before applying. Do not
-- run `supabase db push` blindly against the drifted hosted schema; run this
-- file by itself.
--
-- Still required separately:
--   * `20261116010000_workspace_snapshots.sql` (Stage 3 workspace sync RPC);
--   * the rest of `20261115014000_landlord_verification.sql` (admin review /
--     resubmission RPCs) if those flows are used;
--   * `20261204000000_auth_profile_hardening.sql` (signup trigger/backfill and
--     the case-insensitive username unique index).

-- ---------------------------------------------------------------------------
-- 1. Username sign-in rate limiting (required by `username-auth`)
-- ---------------------------------------------------------------------------

create table if not exists public.username_login_rate_limits (
  bucket_hash text primary key check (bucket_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  attempts integer not null check (attempts > 0)
);

create index if not exists username_login_rate_limits_window_idx
  on public.username_login_rate_limits (window_started_at);

revoke all on public.username_login_rate_limits from public, anon, authenticated;

create or replace function public.consume_username_login_rate_limit(
  p_subject_hash text,
  p_source_hash text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_subject_attempts integer;
  v_source_attempts integer;
begin
  if p_subject_hash !~ '^[0-9a-f]{64}$'
     or p_source_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into public.username_login_rate_limits as limits (
    bucket_hash, window_started_at, attempts
  )
  values (p_subject_hash, v_now, 1)
  on conflict (bucket_hash) do update
  set attempts = case
        when limits.window_started_at <= v_now - interval '15 minutes' then 1
        else limits.attempts + 1
      end,
      window_started_at = case
        when limits.window_started_at <= v_now - interval '15 minutes' then v_now
        else limits.window_started_at
      end
  returning attempts into v_subject_attempts;

  insert into public.username_login_rate_limits as limits (
    bucket_hash, window_started_at, attempts
  )
  values (p_source_hash, v_now, 1)
  on conflict (bucket_hash) do update
  set attempts = case
        when limits.window_started_at <= v_now - interval '15 minutes' then 1
        else limits.attempts + 1
      end,
      window_started_at = case
        when limits.window_started_at <= v_now - interval '15 minutes' then v_now
        else limits.window_started_at
      end
  returning attempts into v_source_attempts;

  delete from public.username_login_rate_limits
  where window_started_at < v_now - interval '1 day';

  return v_subject_attempts <= 5 and v_source_attempts <= 30;
end;
$$;

revoke all on function public.consume_username_login_rate_limit(text, text)
  from public, anon, authenticated;
grant execute on function public.consume_username_login_rate_limit(text, text)
  to service_role;

-- ---------------------------------------------------------------------------
-- 2. Username availability helper (fixes rpc/username_available 404)
-- ---------------------------------------------------------------------------

create or replace function public.username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    nullif(trim(p_username), '') is not null
    and not exists (
      select 1
      from public.profiles p
      where lower(p.username) = lower(trim(p_username))
    );
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Private verification document storage (fixes HTTP 400 on JPG upload)
-- ---------------------------------------------------------------------------
-- The app-visible failure is HTTP 400 because Storage returns a JSON body with
-- `statusCode: 404` / `NoSuchBucket` for every upload to this missing bucket.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-files',
  'verification-files',
  false,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = 8388608,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists verification_files_read_owner_admin on storage.objects;
create policy verification_files_read_owner_admin on storage.objects
for select to authenticated using (
  bucket_id = 'verification-files'
  and (
    public.is_admin()
    or exists (
      select 1 from public.landlord_verification_applications a
      where a.id::text = (storage.foldername(name))[2]
        and a.landlord_id = auth.uid()
    )
  )
);

drop policy if exists verification_files_insert_owner on storage.objects;
create policy verification_files_insert_owner on storage.objects
for insert to authenticated with check (
  bucket_id = 'verification-files'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.landlord_verification_applications a
    where a.id::text = (storage.foldername(name))[2]
      and a.landlord_id = auth.uid()
      and (
        a.status = 'more_information_requested'
        or (
          a.status = 'pending'
          and not exists (
            select 1 from public.verification_documents d where d.storage_path = name
          )
        )
      )
  )
);

drop policy if exists verification_files_delete_owner_pending on storage.objects;
create policy verification_files_delete_owner_pending on storage.objects
for delete to authenticated using (
  bucket_id = 'verification-files'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.landlord_verification_applications a
    where a.id::text = (storage.foldername(name))[2]
      and a.landlord_id = auth.uid()
      and (
        a.status = 'more_information_requested'
        or (
          a.status = 'pending'
          and not exists (
            select 1 from public.verification_documents d where d.storage_path = name
          )
        )
      )
  )
);

drop policy if exists verification_docs_insert_owner on public.verification_documents;
create policy verification_docs_insert_owner on public.verification_documents
for insert with check (
  document_kind in ('id_front', 'id_back', 'selfie', 'proof_of_address', 'ownership_proof')
  and exists (
    select 1
    from public.landlord_verification_applications a
    where a.id = application_id
      and a.landlord_id = auth.uid()
      and a.status in ('pending', 'more_information_requested')
  )
  and exists (
    select 1 from storage.objects o
    where o.bucket_id = 'verification-files'
      and o.name = storage_path
      and (storage.foldername(o.name))[1] = auth.uid()::text
      and (storage.foldername(o.name))[2] = application_id::text
  )
);

drop policy if exists verification_docs_delete_owner_info_request on public.verification_documents;
create policy verification_docs_delete_owner_info_request on public.verification_documents
for delete using (
  exists (
    select 1
    from public.landlord_verification_applications a
    where a.id = application_id
      and a.landlord_id = auth.uid()
      and a.status = 'more_information_requested'
  )
);

drop policy if exists verification_delete_owner_pending on public.landlord_verification_applications;
create policy verification_delete_owner_pending on public.landlord_verification_applications
for delete using (
  landlord_id = auth.uid()
  and status in ('pending', 'more_information_requested')
);
