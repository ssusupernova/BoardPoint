-- Harden the auth -> profile synchronization that runs when someone signs up.
--
-- The previous trigger could abort the whole auth.users insert (and therefore
-- the signup request) with a unique_violation when the requested username was
-- already taken. It also did not guarantee that every existing auth user had a
-- matching profile row. This migration makes the trigger defensive and
-- backfills any missing profiles so authentication and profile data stay in
-- sync.

create unique index if not exists profiles_username_ci_unique
  on public.profiles (lower(username))
  where username is not null;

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
begin
  insert into public.profiles (id, full_name, username, role)
  values (new.id, resolved_name, desired_username, resolved_role)
  on conflict (id) do nothing;
  return new;
exception
  when unique_violation then
    -- The username was claimed by another account (possibly a race between two
    -- signups). Create the profile without a username instead of failing the
    -- entire auth signup transaction.
    insert into public.profiles (id, full_name, username, role)
    values (new.id, resolved_name, null, resolved_role)
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Lets the signup form reject a taken username *before* calling auth.signUp,
-- which avoids a confusing "database error saving new user" response.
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

-- Backfill profiles for auth users whose profile insert never completed.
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
    split_part(r.email, '@', 1),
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
