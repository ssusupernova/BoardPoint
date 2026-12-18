-- Renter room-interaction tracking used by the personalized "Top Picks" feed.
--
-- A single row per (renter, room) records how often a signed-in renter opened a
-- listing and when they last did so. Views are incremented through
-- `record_room_view` so concurrent visits cannot lose counts to a read-modify-
-- write race. Only authenticated renters can record or read their own rows.

create table if not exists public.renter_room_interactions (
  renter_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  view_count integer not null default 0 check (view_count >= 0),
  last_viewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (renter_id, room_id)
);

create index if not exists renter_room_interactions_renter_recent_idx
  on public.renter_room_interactions (renter_id, last_viewed_at desc);

alter table public.renter_room_interactions enable row level security;

drop policy if exists renter_room_interactions_select_own on public.renter_room_interactions;
create policy renter_room_interactions_select_own on public.renter_room_interactions
for select to authenticated using (renter_id = auth.uid());

drop policy if exists renter_room_interactions_insert_own on public.renter_room_interactions;
create policy renter_room_interactions_insert_own on public.renter_room_interactions
for insert to authenticated with check (renter_id = auth.uid());

drop policy if exists renter_room_interactions_update_own on public.renter_room_interactions;
create policy renter_room_interactions_update_own on public.renter_room_interactions
for update to authenticated
using (renter_id = auth.uid())
with check (renter_id = auth.uid());

drop policy if exists renter_room_interactions_delete_own on public.renter_room_interactions;
create policy renter_room_interactions_delete_own on public.renter_room_interactions
for delete to authenticated using (renter_id = auth.uid());

grant select, insert, update, delete on public.renter_room_interactions to authenticated;

-- Atomically bump a renter's view counter for a room. SECURITY DEFINER so the
-- increment is a single statement and cannot be forged for another renter: the
-- renter id always comes from `auth.uid()`. Landlords, admins, and signed-out
-- visitors are ignored instead of raising, keeping the room page resilient.
create or replace function public.record_room_view(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or p_room_id is null then
    return;
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_uid
      and p.role::text = 'renter'
  ) then
    return;
  end if;

  if not exists (
    select 1 from public.rooms r where r.id = p_room_id
  ) then
    return;
  end if;

  insert into public.renter_room_interactions (renter_id, room_id, view_count, last_viewed_at)
  values (v_uid, p_room_id, 1, now())
  on conflict (renter_id, room_id) do update
    set view_count = public.renter_room_interactions.view_count + 1,
        last_viewed_at = excluded.last_viewed_at;
end;
$$;

revoke all on function public.record_room_view(uuid) from public;
grant execute on function public.record_room_view(uuid) to authenticated;
