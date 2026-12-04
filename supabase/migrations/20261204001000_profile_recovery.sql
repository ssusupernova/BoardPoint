-- Recover profiles for accounts whose auth user exists but profile row does not.
--
-- Profiles are normally created by the `handle_new_user` trigger. That trigger
-- can be missing on older databases, or its insert can fail while the auth user
-- is still created, which leaves the client unable to load a profile. This
-- migration adds a narrowly-scoped, idempotent recovery function and backfills
-- any existing gaps.
--
-- Safety:
--   * `auth.uid()` identifies the caller; no user id is accepted as a parameter.
--   * The function only inserts when the profile is missing (`on conflict`).
--   * It never updates or overwrites an existing profile.
--   * It only grants execute to authenticated users.

create or replace function public.ensure_my_profile()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_desired_username text;
  v_full_name text;
  v_role public.app_role;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to restore a profile.';
  end if;

  if exists (select 1 from public.profiles p where p.id = v_user_id) then
    return;
  end if;

  select
    nullif(lower(trim(u.raw_user_meta_data->>'username')), ''),
    coalesce(
      nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(u.raw_user_meta_data->>'name'), ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'BoardPoint user'
    ),
    case
      when u.raw_user_meta_data->>'role' = 'landlord' then 'landlord'::public.app_role
      else 'renter'::public.app_role
    end
  into v_desired_username, v_full_name, v_role
  from auth.users u
  where u.id = v_user_id;

  if not found then
    raise exception 'The authenticated account could not be found.';
  end if;

  -- Never claim a username that another profile already owns.
  if v_desired_username is not null and exists (
    select 1
    from public.profiles p
    where lower(p.username) = v_desired_username
  ) then
    v_desired_username := null;
  end if;

  begin
    insert into public.profiles (id, full_name, username, role)
    values (v_user_id, v_full_name, v_desired_username, v_role)
    on conflict (id) do nothing;
  exception
    when unique_violation then
      -- A concurrent account claimed the username between the check above and
      -- this insert. Create the profile without a username instead.
      insert into public.profiles (id, full_name, username, role)
      values (v_user_id, v_full_name, null, v_role)
      on conflict (id) do nothing;
  end;
end;
$$;

revoke all on function public.ensure_my_profile() from public, anon;
grant execute on function public.ensure_my_profile() to authenticated;

-- Backfill profiles for auth users whose profile insert never completed.
-- Existing profiles are left untouched.
with missing_profiles as (
  select
    u.id,
    u.raw_user_meta_data,
    u.email,
    nullif(lower(trim(u.raw_user_meta_data->>'username')), '') as desired_username
  from auth.users u
  where not exists (
    select 1 from public.profiles p where p.id = u.id
  )
),
ranked_profiles as (
  select
    m.*,
    row_number() over (
      partition by m.desired_username
      order by m.id
    ) as username_rank
  from missing_profiles m
)
insert into public.profiles (id, full_name, username, role, account_status)
select
  r.id,
  coalesce(
    nullif(trim(r.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(r.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(r.email, ''), '@', 1), ''),
    'BoardPoint user'
  ),
  case
    when r.desired_username is not null
      and r.username_rank = 1
      and not exists (
        select 1 from public.profiles p
        where lower(p.username) = r.desired_username
      )
    then r.desired_username
    else null
  end,
  case
    when r.raw_user_meta_data->>'role' = 'landlord' then 'landlord'::public.app_role
    else 'renter'::public.app_role
  end,
  'active'
from ranked_profiles r
on conflict (id) do nothing;
