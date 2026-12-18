-- Persist structured registration details on the profile and provision the
-- private avatar bucket.
--
-- Sign-up collects emergency-contact details for renters. Those values are
-- passed through `auth.signUp({ options: { data } })` and copied into the
-- profile by the auth trigger, so they are available even when email
-- confirmation delays the first session. The columns and bucket may already
-- exist in the hosted project; every statement is additive and idempotent.
--
-- Review before applying: `supabase db push` (or run this file in the SQL
-- editor). It never drops or recreates existing data.

alter table public.profiles
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_phone text,
  add column if not exists emergency_contact_relationship text,
  add column if not exists avatar_path text;

grant select on public.profiles to authenticated;
grant update (
  full_name,
  username,
  phone,
  emergency_contact,
  emergency_contact_name,
  emergency_contact_phone,
  emergency_contact_relationship,
  avatar_path
) on public.profiles to authenticated;

-- Recreate the defensive profile trigger so signup metadata (name, username,
-- role and emergency contact) lands in one insert. Username collisions still
-- create a profile without a username rather than aborting the auth signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  desired_username text := nullif(lower(trim(new.raw_user_meta_data->>'username')), '');
  resolved_name text := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    split_part(new.email, '@', 1),
    'BoardPoint user'
  );
  resolved_role public.app_role := case
    when new.raw_user_meta_data->>'role' = 'landlord' then 'landlord'::public.app_role
    else 'renter'::public.app_role
  end;
  contact_name text := nullif(trim(new.raw_user_meta_data->>'emergency_contact_name'), '');
  contact_phone text := nullif(trim(new.raw_user_meta_data->>'emergency_contact_phone'), '');
  contact_relationship text := nullif(
    trim(new.raw_user_meta_data->>'emergency_contact_relationship'),
    ''
  );
begin
  insert into public.profiles (
    id,
    full_name,
    username,
    role,
    emergency_contact_name,
    emergency_contact_phone,
    emergency_contact_relationship
  )
  values (
    new.id,
    resolved_name,
    desired_username,
    resolved_role,
    case when resolved_role = 'renter'::public.app_role then contact_name end,
    case when resolved_role = 'renter'::public.app_role then contact_phone end,
    case when resolved_role = 'renter'::public.app_role then contact_relationship end
  )
  on conflict (id) do nothing;
  return new;
exception
  when unique_violation then
    insert into public.profiles (
      id,
      full_name,
      username,
      role,
      emergency_contact_name,
      emergency_contact_phone,
      emergency_contact_relationship
    )
    values (
      new.id,
      resolved_name,
      null,
      resolved_role,
      case when resolved_role = 'renter'::public.app_role then contact_name end,
      case when resolved_role = 'renter'::public.app_role then contact_phone end,
      case when resolved_role = 'renter'::public.app_role then contact_relationship end
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Private avatars. Uploads live under `<auth uid>/<file>`; each authenticated
-- user can only read/write their own folder. Public reads are disabled.
insert into storage.buckets (id, name, public)
values ('profile-avatars', 'profile-avatars', false)
on conflict (id) do nothing;

drop policy if exists profile_avatars_select_own on storage.objects;
create policy profile_avatars_select_own on storage.objects
for select to authenticated
using (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists profile_avatars_insert_own on storage.objects;
create policy profile_avatars_insert_own on storage.objects
for insert to authenticated
with check (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists profile_avatars_update_own on storage.objects;
create policy profile_avatars_update_own on storage.objects
for update to authenticated
using (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists profile_avatars_delete_own on storage.objects;
create policy profile_avatars_delete_own on storage.objects
for delete to authenticated
using (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);
