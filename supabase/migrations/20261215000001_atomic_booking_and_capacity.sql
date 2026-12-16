-- ============================================================================
-- PROPOSED MIGRATION (REQUIRES PROJECT OWNER APPROVAL BEFORE EXECUTION)
-- Purpose: Atomic rental request decision, direct tenancy capacity enforcement,
--          private-room conflict prevention, and shared-room occupant limits.
-- ============================================================================

-- 1. Track occupant_count per tenancy (defaults safely to 1 for existing rows).
alter table public.tenancies
  add column if not exists occupant_count integer not null default 1
  check (occupant_count > 0);

-- 2. Prevent duplicate capacity-consuming tenancies from the same rental request.
create unique index if not exists tenancies_unique_active_request_idx
  on public.tenancies (rental_request_id)
  where rental_request_id is not null and status in ('active', 'pending');

-- 3. Trigger function to enforce room capacity on ANY direct INSERT/UPDATE
--    into public.tenancies (prevents direct-write bypass of RPCs).
create or replace function public.enforce_tenancy_room_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room_type text;
  v_max_capacity integer;
  v_effective_capacity integer;
  v_occupied integer;
  v_new_start date;
  v_new_end date;
begin
  -- Ended tenancies do not consume capacity.
  if new.room_id is null or new.status not in ('active', 'pending') then
    return new;
  end if;

  -- Lock the room row for the duration of this transaction.
  select r.room_type, coalesce(r.max_capacity, 1)
    into v_room_type, v_max_capacity
  from public.rooms r
  where r.id = new.room_id
  for update;

  if not found then
    raise exception 'ROOM_NOT_FOUND: The selected room does not exist.';
  end if;

  v_effective_capacity := case
    when v_room_type = 'private_room' then 1
    else greatest(1, v_max_capacity)
  end;

  v_new_start := coalesce(new.lease_start, current_date);
  v_new_end := coalesce(new.lease_end, '9999-12-31'::date);

  if v_new_end < v_new_start then
    raise exception 'INVALID_LEASE_DATES: Lease end date cannot be earlier than start date.';
  end if;

  select coalesce(sum(t.occupant_count), 0)
    into v_occupied
  from public.tenancies t
  where t.room_id = new.room_id
    and t.id <> new.id
    and t.status in ('active', 'pending')
    and coalesce(t.lease_start, t.created_at::date) < v_new_end
    and v_new_start < coalesce(t.lease_end, '9999-12-31'::date);

  if v_occupied + new.occupant_count > v_effective_capacity then
    if v_room_type = 'private_room' then
      raise exception 'ROOM_UNAVAILABLE: This room is no longer available for the selected rental period.';
    end if;
    raise exception 'ROOM_CAPACITY_EXCEEDED: This room has reached its maximum occupant capacity.';
  end if;

  return new;
end;
$$;

drop trigger if exists tenancies_enforce_room_capacity on public.tenancies;
create trigger tenancies_enforce_room_capacity
  before insert or update of room_id, status, lease_start, lease_end, occupant_count
  on public.tenancies
  for each row
  execute function public.enforce_tenancy_room_capacity();

-- 4. Atomic RPC: approve or decline a pending rental request in one transaction.
create or replace function public.decide_rental_request_atomic(
  p_request_id uuid,
  p_decision text,
  p_lease_start date default current_date,
  p_lease_end date default null,
  p_occupant_count integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_req record;
  v_room record;
  v_effective_capacity integer;
  v_occupied integer;
  v_tenancy_id uuid;
  v_new_end date := coalesce(p_lease_end, '9999-12-31'::date);
  v_next_availability text;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED: Please sign in before deciding a request.';
  end if;

  if not public.is_verified_landlord() then
    raise exception 'FORBIDDEN: Verified landlord approval is required.';
  end if;

  if p_decision not in ('approve', 'decline') then
    raise exception 'INVALID_DECISION: Decision must be approve or decline.';
  end if;

  select rr.*, r.property_id, p.landlord_id
    into v_req
  from public.rental_requests rr
  join public.rooms r on r.id = rr.room_id
  join public.properties p on p.id = r.property_id
  where rr.id = p_request_id
  for update of rr;

  if not found then
    raise exception 'REQUEST_NOT_FOUND: This rental request no longer exists.';
  end if;

  if v_req.landlord_id <> v_uid then
    raise exception 'FORBIDDEN: You do not own this property.';
  end if;

  if v_req.status <> 'pending' then
    raise exception 'REQUEST_ALREADY_DECIDED: Another decision was already recorded for this request.';
  end if;

  if p_decision = 'decline' then
    update public.rental_requests
       set status = 'rejected',
           decided_at = now(),
           updated_at = now()
     where id = p_request_id;

    return jsonb_build_object(
      'request_id', p_request_id,
      'status', 'rejected',
      'tenancy_id', null
    );
  end if;

  -- Lock the room row before reading capacity and availability.
  select r.id, r.room_type, r.monthly_rent, coalesce(r.max_capacity, 1) as max_capacity, r.availability
    into v_room
  from public.rooms r
  where r.id = v_req.room_id
  for update;

  if lower(coalesce(v_room.availability, '')) <> 'available' then
    raise exception 'ROOM_UNAVAILABLE: This room is no longer available for the selected rental period.';
  end if;

  v_effective_capacity := case
    when v_room.room_type = 'private_room' then 1
    else greatest(1, v_room.max_capacity)
  end;

  select coalesce(sum(t.occupant_count), 0)
    into v_occupied
  from public.tenancies t
  where t.room_id = v_room.id
    and t.status in ('active', 'pending')
    and coalesce(t.lease_start, t.created_at::date) < v_new_end
    and coalesce(p_lease_start, current_date) < coalesce(t.lease_end, '9999-12-31'::date);

  if v_occupied + greatest(1, p_occupant_count) > v_effective_capacity then
    if v_room.room_type = 'private_room' then
      raise exception 'ROOM_UNAVAILABLE: This room is no longer available for the selected rental period.';
    end if;
    raise exception 'ROOM_CAPACITY_EXCEEDED: This room has reached its maximum occupant capacity.';
  end if;

  insert into public.tenancies (
    landlord_id,
    renter_id,
    property_id,
    room_id,
    rental_request_id,
    monthly_rent,
    status,
    lease_start,
    lease_end,
    occupant_count
  ) values (
    v_uid,
    v_req.renter_id,
    v_req.property_id,
    v_req.room_id,
    p_request_id,
    coalesce(v_room.monthly_rent, 0),
    'active',
    coalesce(p_lease_start, current_date),
    p_lease_end,
    greatest(1, p_occupant_count)
  )
  returning id into v_tenancy_id;

  update public.rental_requests
     set status = 'approved',
         decided_at = now(),
         updated_at = now()
   where id = p_request_id;

  v_next_availability := case
    when v_occupied + greatest(1, p_occupant_count) >= v_effective_capacity then 'occupied'
    else 'available'
  end;

  update public.rooms
     set availability = v_next_availability,
         updated_at = now()
   where id = v_room.id;

  return jsonb_build_object(
    'request_id', p_request_id,
    'status', 'approved',
    'tenancy_id', v_tenancy_id,
    'room_availability', v_next_availability
  );
end;
$$;

revoke all on function public.decide_rental_request_atomic(uuid, text, date, date, integer) from public, anon;
grant execute on function public.decide_rental_request_atomic(uuid, text, date, date, integer) to authenticated;
