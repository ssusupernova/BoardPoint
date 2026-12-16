-- APPROVAL REQUIRED. Not an automatic migration. Requires reviewed 01 results.
-- Supersedes the unapproved 20261215 capacity draft and the legacy mirror trigger.
-- Verify all legacy quantities before accepting a default of one. If equivalent
-- fields already exist under different names, reconcile the contract first.
-- Periods are [lease_start, lease_end); a null end is open. No availability cache:
-- rooms.availability is the manual gate, tenancies supply date-dependent capacity.
begin;
lock table public.rooms, public.tenancies, public.rental_requests in share row exclusive mode;
alter table public.tenancies add column if not exists occupant_count integer not null default 1;
alter table public.rental_requests
  add column if not exists requested_move_in_date date,
  add column if not exists requested_lease_end date,
  add column if not exists proposed_rent numeric(12,2),
  add column if not exists occupant_count integer;
alter table public.tenancies add constraint bp_valid_tenancy check (
  occupant_count is not null and occupant_count>0 and (lease_end is null or lease_start is null or lease_end>lease_start)
  and (status<>'active' or room_id is not null));
alter table public.rooms add constraint bp_positive_capacity check (max_capacity is not null and max_capacity>0);
alter table public.rental_requests add constraint bp_request_terms check (
  (occupant_count is null or occupant_count>0) and (proposed_rent is null or proposed_rent>0)
  and (requested_lease_end is null or requested_lease_end>requested_move_in_date));
create unique index bp_pending_request on public.rental_requests(renter_id,room_id) where status='pending';
create unique index bp_request_tenancy on public.tenancies(rental_request_id) where rental_request_id is not null;
create index bp_tenancy_period on public.tenancies(room_id,lease_start,lease_end) where status in ('active','pending');

do $$ begin
  if exists(select from public.tenancies t left join public.properties p on p.id=t.property_id
    left join public.rooms r on r.id=t.room_id where p.landlord_id is distinct from t.landlord_id
    or (t.room_id is not null and r.property_id is distinct from t.property_id)
    or t.status not in ('active','pending','ended'))
    or exists(select from public.rooms where room_type not in ('private_room','shared_room','bed_space'))
    or exists(select from public.rental_requests where status not in ('pending','approved','rejected','withdrawn'))
  then raise exception 'Review existing ownership, room types and statuses'; end if;
  if to_regprocedure('public.decide_rental_request_atomic(uuid,text,date,date,integer)') is not null then
    revoke execute on function public.decide_rental_request_atomic(uuid,text,date,date,integer) from public,anon,authenticated;
  end if;
end $$;
drop trigger if exists tenancies_enforce_room_capacity on public.tenancies;

-- A running peak, not the sum of all leases intersecting a long request.
-- Grouping same-day edges before the window makes adjacent leases legal.
create function public.bp_peak(p_room uuid, p_start date, p_end date)
returns table(people bigint, bookings bigint) language sql volatile security definer set search_path='' as $$
  with leases as (
    select greatest(coalesce(t.lease_start,'-infinity'::date),p_start) as starts,
           t.lease_end as ends, t.occupant_count as qty
      from public.tenancies t where t.room_id=p_room and t.status in ('active','pending')
       and daterange(t.lease_start,t.lease_end,'[)') && daterange(p_start,p_end,'[)')
  ), edges as (
    select starts d,qty delta,1 n from leases union all
    select ends,-qty,-1 from leases where ends is not null
  ), usage as (
    select sum(delta) over w persons, sum(n) over w reservations from edges
      window w as (order by d range unbounded preceding)
  ) select coalesce(max(persons),0),coalesce(max(reservations),0) from usage;
$$;
revoke all on function public.bp_peak(uuid,date,date) from public,anon,authenticated;

create function public.bp_check_room(p_room uuid) returns void
language plpgsql security definer set search_path='' as $$
declare r public.rooms; peak record;
begin
  select * into strict r from public.rooms where id=p_room for update;
  select * into peak from public.bp_peak(p_room,null,null);
  if peak.people>r.max_capacity or (r.room_type='private_room' and peak.bookings>1) then
    raise exception 'Room capacity or exclusive reservation conflict';
  end if;
end $$;
revoke all on function public.bp_check_room(uuid) from public,anon,authenticated;
do $$ declare room uuid; begin
  for room in select id from public.rooms order by id loop perform public.bp_check_room(room); end loop;
end $$;

-- AFTER triggers see every row of a bulk operation. Touch each room in stable
-- order to serialize even under repeatable read (stale snapshots must abort).
create function public.bp_tenancy_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare room uuid; old_room uuid; new_room uuid; r public.rooms; owner uuid;
begin
  if tg_op<>'INSERT' then old_room:=old.room_id; end if;
  if tg_op<>'DELETE' then new_room:=new.room_id; end if;
  for room in select distinct x from unnest(array[old_room,new_room]) x where x is not null order by x loop
    update public.rooms set updated_at=clock_timestamp() where id=room returning * into r;
    if not found then raise exception 'Missing room'; end if;
    if room=new_room then
      if r.property_id<>new.property_id then raise exception 'Room and property do not match'; end if;
      if new.status in ('active','pending') and r.availability is distinct from 'available' and
         (tg_op='INSERT' or old_room is distinct from new_room or old.status='ended'
          or new.occupant_count>old.occupant_count or not (daterange(new.lease_start,new.lease_end,'[)') <@ daterange(old.lease_start,old.lease_end,'[)')))
      then raise exception 'Room is not available'; end if;
    end if;
    perform public.bp_check_room(room);
  end loop;
  if tg_op='DELETE' then return old; end if;
  select p.landlord_id into strict owner from public.properties p where id=new.property_id for share;
  if owner is distinct from new.landlord_id or (auth.uid() is not null and not public.is_admin()
    and (auth.uid()<>owner or not public.is_verified_landlord())) then raise exception 'Not authorized for this tenancy'; end if;
  if tg_op='UPDATE' and (old.renter_id<>new.renter_id or old.landlord_id<>new.landlord_id
    or old.rental_request_id is distinct from new.rental_request_id) then raise exception 'Cannot relink a tenancy'; end if;
  if new.rental_request_id is not null and tg_op='INSERT' and not exists (
    select from public.rental_requests q where q.id=new.rental_request_id and q.status='approved'
      and q.room_id=new.room_id and q.renter_id=new.renter_id and q.occupant_count=new.occupant_count
  ) then raise exception 'Invalid rental request link'; end if;
  return new;
end $$;
revoke all on function public.bp_tenancy_guard() from public,anon,authenticated;
create trigger bp_guard_tenancies after insert or update or delete on public.tenancies
for each row execute function public.bp_tenancy_guard();

create function public.bp_room_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.property_id<>old.property_id then raise exception 'Cannot move a room between properties'; end if;
  if new.room_type not in ('private_room','shared_room','bed_space') then raise exception 'Unknown room type'; end if;
  perform public.bp_check_room(new.id);
  return new;
end $$;
revoke all on function public.bp_room_guard() from public,anon,authenticated;
create trigger bp_guard_rooms after update of max_capacity,room_type,property_id on public.rooms
for each row execute function public.bp_room_guard();

-- Do not expose profile rows, occupancy totals or reservation dates to other renters.
create function public.bp_visible(p public.properties) returns boolean language sql stable security definer set search_path='' as $$
  select p.listing_status='published' and coalesce(to_jsonb(p)->>'moderation_status','approved') in ('active','approved')
    and exists(select from public.profiles u where u.id=p.landlord_id and u.account_status='active' and u.role='landlord')
    and coalesce((select a.status='approved' from public.landlord_verification_applications a
      where a.landlord_id=p.landlord_id order by a.submitted_at desc limit 1),false);
$$;
revoke all on function public.bp_visible(public.properties) from public,anon,authenticated;
create function public.boardpoint_available_rooms() returns table(room_id uuid)
language sql security definer set search_path='' as $$
  select r.id from public.rooms r join public.properties p on p.id=r.property_id
  cross join lateral public.bp_peak(r.id,(now() at time zone 'Asia/Manila')::date,(now() at time zone 'Asia/Manila')::date+1) peak
  where exists(select from public.profiles me where me.id=auth.uid() and me.role='renter' and me.account_status='active')
    and public.bp_visible(p) and r.availability='available' and r.monthly_rent>0 and peak.people<r.max_capacity
    and (r.room_type<>'private_room' or peak.bookings=0);
$$;

-- Existing inbox FK references profiles, despite the legacy recipient column name.
-- Reserve the server-generated ID namespace: self-service can still set is_read.
create function public.bp_request_notice() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid; title_text text; label text; event text; place text;
begin
  select p.landlord_id, p.name||' · '||r.label into strict recipient,place from public.rooms r
    join public.properties p on p.id=r.property_id where r.id=new.room_id;
  if tg_op='INSERT' then
    title_text:='New rental request'; label:='Pending'; event:='submitted';
  elsif new.status is distinct from old.status and new.status in ('approved','rejected') then
    recipient:=new.renter_id; event:=new.status;
    label:=case when event='approved' then 'Approved' else 'Declined' end;
    title_text:='Rental request '||lower(label);
  else return new; end if;
  insert into public.renter_notifications(id,renter_id,category,day,timestamp_label,title,description,status_label,is_read,created_at)
  values('request-'||new.id||'-'||event,recipient,'request','today','',title_text,place,label,false,now());
  return new;
end $$;
revoke all on function public.bp_request_notice() from public,anon,authenticated;
create trigger bp_request_notice after insert or update of status on public.rental_requests
for each row execute function public.bp_request_notice();
create policy bp_reserved_notice_ids on public.renter_notifications as restrictive for insert to authenticated
  with check (id not like 'request-%');
create policy bp_protect_notice_delete on public.renter_notifications as restrictive for delete to authenticated
  using (id not like 'request-%');
revoke update on public.renter_notifications from public,anon,authenticated;
grant update(is_read) on public.renter_notifications to authenticated;

-- The RPCs are the only unprivileged writers of requests. Keep existing read RLS.
revoke insert,update,delete on public.rental_requests from public,anon,authenticated;
revoke insert,delete on public.tenancies from public,anon,authenticated;
create function public.boardpoint_request_names() returns table(request_id uuid,full_name text)
language sql stable security definer set search_path='' as $$
  select q.id,u.full_name from public.rental_requests q join public.profiles u on u.id=q.renter_id
  join public.rooms r on r.id=q.room_id join public.properties p on p.id=r.property_id
  where auth.uid()=p.landlord_id and public.is_verified_landlord();
$$;

create function public.boardpoint_submit_request(p_room uuid,p_start date,p_rent numeric,p_count integer,p_message text,
  p_end date default null) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); r public.rooms; p public.properties; request_id uuid; peak record;
begin
  if not exists(select from public.profiles where id=actor and role='renter' and account_status='active')
    then raise exception 'Active renter account required'; end if;
  if p_start is null or p_start<(now() at time zone 'Asia/Manila')::date or p_end<=p_start or p_count is null
    or p_count<1 or length(p_message)>1000 then raise exception 'Invalid dates, quantity or message'; end if;
  select * into strict r from public.rooms where id=p_room for update;
  select * into strict p from public.properties where id=r.property_id for share;
  if public.bp_visible(p) is not true or r.availability is distinct from 'available' or r.monthly_rent<=0
    or p_rent is distinct from r.monthly_rent then raise exception 'Listing unavailable or rent changed'; end if;
  select * into peak from public.bp_peak(r.id,p_start,p_end);
  if peak.people+p_count>r.max_capacity or (r.room_type='private_room' and peak.bookings>0) then
    raise exception 'Insufficient capacity during this period'; end if;
  if exists(select from public.tenancies t where t.renter_id=actor and t.room_id=p_room and t.status in ('active','pending')
    and daterange(t.lease_start,t.lease_end,'[)') && daterange(p_start,p_end,'[)')) then raise exception 'Already booked'; end if;
  insert into public.rental_requests(room_id,renter_id,message,status,submitted_at,requested_move_in_date,requested_lease_end,proposed_rent,occupant_count)
  values(p_room,actor,coalesce(p_message,''),'pending',now(),p_start,p_end,r.monthly_rent,p_count) returning id into request_id;
  return request_id;
end $$;

create function public.boardpoint_withdraw_request(p_request uuid) returns uuid
language plpgsql security definer set search_path='' as $$
begin
  update public.rental_requests set status='withdrawn' where id=p_request and renter_id=auth.uid() and status='pending';
  if not found then raise exception 'Only your pending request can be withdrawn'; end if;
  return p_request;
end $$;

create function public.boardpoint_decide_request(p_request uuid,p_decision text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); q public.rental_requests; r public.rooms; p public.properties; peak record; tenancy uuid;
begin
  if actor is null or public.is_verified_landlord() is not true or p_decision is null or p_decision not in ('approve','decline')
    then raise exception 'Verified owner and valid decision required'; end if;
  select a.* into q from public.rental_requests a join public.rooms b on b.id=a.room_id
    join public.properties c on c.id=b.property_id where a.id=p_request and c.landlord_id=actor for update of a;
  if not found or q.status is distinct from 'pending' then raise exception 'Request unavailable or already decided'; end if;
  select * into strict r from public.rooms where id=q.room_id for update;
  select * into strict p from public.properties where id=r.property_id for share;
  if p.landlord_id is distinct from actor then raise exception 'Not authorized'; end if;
  if p_decision='decline' then
    update public.rental_requests set status='rejected',decided_at=now() where id=q.id;
    return jsonb_build_object('request_id',q.id,'status','rejected');
  end if;
  if public.bp_visible(p) is not true or r.availability is distinct from 'available' or q.proposed_rent is null
    or q.proposed_rent is distinct from r.monthly_rent or q.occupant_count is null or q.requested_move_in_date is null
    or q.requested_lease_end<=current_date or not exists(select from public.profiles u where u.id=q.renter_id and u.role='renter' and u.account_status='active')
    then raise exception 'Listing or terms unavailable. Ask the renter to resubmit with current details.'; end if;
  select * into peak from public.bp_peak(r.id,q.requested_move_in_date,q.requested_lease_end);
  if exists(select from public.tenancies t where t.renter_id=q.renter_id and t.room_id=r.id and t.status in ('active','pending')
    and daterange(t.lease_start,t.lease_end,'[)') && daterange(q.requested_move_in_date,q.requested_lease_end,'[)'))
    then raise exception 'Renter already booked for this period'; end if;
  if peak.people+q.occupant_count>r.max_capacity or (r.room_type='private_room' and peak.bookings>0)
    then raise exception 'Room no longer available for this party and period'; end if;
  update public.rental_requests set status='approved',decided_at=now() where id=q.id;
  insert into public.tenancies(landlord_id,renter_id,property_id,room_id,rental_request_id,monthly_rent,status,lease_start,lease_end,occupant_count)
    values(actor,q.renter_id,p.id,r.id,q.id,q.proposed_rent,'active',q.requested_move_in_date,q.requested_lease_end,q.occupant_count)
    returning id into tenancy;
  return jsonb_build_object('request_id',q.id,'status','approved','tenancy_id',tenancy);
end $$;

-- Direct registration links a verified account instead of writing a free-text
-- tenant or changing the renter's profile. The first bill shares this transaction.
create function public.boardpoint_register_tenant(p_property uuid,p_room uuid,p_email text,p_rent numeric,p_notes text,
  p_activate boolean,p_start date,p_end date,p_deposit numeric) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); renter uuid; tenancy uuid; r public.rooms; rent numeric;
begin
  if actor is null or public.is_verified_landlord() is not true or public.owns_property(p_property) is not true
    then raise exception 'Verified owner required'; end if;
  if p_room is not null then
    select * into strict r from public.rooms where id=p_room and property_id=p_property for update;
  end if;
  perform 1 from public.properties where id=p_property and landlord_id=actor for share;
  if not found then raise exception 'Ownership changed'; end if;
  select u.id into renter from auth.users u join public.profiles f on f.id=u.id
    where lower(u.email)=lower(btrim(p_email)) and u.email_confirmed_at is not null and f.account_status='active' and f.role='renter';
  rent:=coalesce(p_rent,r.monthly_rent);
  if renter is null or rent is null or rent<=0 or rent<>round(rent,2) or p_deposit<0 or p_deposit<>round(p_deposit,2)
    or p_activate is null or (p_activate and (p_start is null or p_room is null)) or p_end<=p_start then
    raise exception 'Verify the registered renter email, rent, room and dates'; end if;
  insert into public.tenancies(landlord_id,renter_id,property_id,room_id,monthly_rent,status,lease_start,lease_end,security_deposit,notes,occupant_count)
  values(actor,renter,p_property,case when p_activate then p_room end,rent,case when p_activate then 'active' else 'pending' end,
    p_start,p_end,p_deposit,p_notes,1) returning id into tenancy;
  if p_activate then
    insert into public.rent_bills(tenancy_id,property_id,amount,due_date,billing_period_start,billing_period_end,status)
    values(tenancy,p_property,rent,p_start,p_start,least((p_start+interval '1 month')::date,p_end)-1,'unpaid');
  end if;
  return tenancy;
end $$;

revoke all on function public.boardpoint_available_rooms(), public.boardpoint_request_names(),
  public.boardpoint_submit_request(uuid,date,numeric,integer,text,date),public.boardpoint_withdraw_request(uuid),
  public.boardpoint_decide_request(uuid,text),public.boardpoint_register_tenant(uuid,uuid,text,numeric,text,boolean,date,date,numeric)
  from public,anon,authenticated;
grant execute on function public.boardpoint_available_rooms(), public.boardpoint_request_names(),
  public.boardpoint_submit_request(uuid,date,numeric,integer,text,date),public.boardpoint_withdraw_request(uuid),
  public.boardpoint_decide_request(uuid,text),public.boardpoint_register_tenant(uuid,uuid,text,numeric,text,boolean,date,date,numeric)
  to authenticated;
commit;
