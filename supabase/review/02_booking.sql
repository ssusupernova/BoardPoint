-- REVIEW ONLY, one-time. See rollout.md. Requires owner approval of inclusive
-- Manila days [start,end], room availability provenance and notification/bill
-- categories from 01. Never run the superseded 20261215 draft alongside this.
begin;
set local lock_timeout='5s';
lock table public.properties, public.rooms, public.rental_requests, public.tenancies,
  public.notifications, public.renter_notifications in share row exclusive mode;
-- No silent backfill of party sizes. A new tenancy since the audit stops rollout.
do $$ begin
  if exists(select from public.tenancies) then raise exception 'Re-audit existing tenancies and document actual quantities before rollout'; end if;
  if exists(select from public.rental_requests where status='approved') then raise exception 'Missing approved tenancy'; end if;
  if exists(select from public.rooms where max_capacity<1 or max_capacity is null) then raise exception 'Invalid room capacity'; end if;
  if to_regprocedure('public.decide_rental_request_atomic(uuid,text,date,date,integer)') is not null then
    raise exception 'Unexpected legacy writer: inspect and retire before rollout';
  end if;
end $$;
alter table public.tenancies add column occupant_count integer not null check(occupant_count>0);
alter table public.rental_requests add column occupant_count integer check(occupant_count>0);
-- The renter form requests an open-ended stay. A finite end can be agreed at
-- registration or set by the landlord on a reservation before another booking.
create unique index bp_pending_request on public.rental_requests(renter_id,room_id) where status='pending';
create index bp_tenancy_period on public.tenancies(room_id,lease_start,lease_end) where status in ('reserved','active');
create unique index bp_request_event on public.notifications(user_id,related_id,category)
  where related_table='rental_requests' and category='request';

-- Close both whole-table and explicit column grants. No legacy or client-side
-- request writers; historical mirror rows stay intact. Abort on inherited writes.
do $$ declare tab regclass; cols text; client text; begin
  foreach tab in array array['public.rental_requests'::regclass,'public.tenancies'::regclass,
    'public.renter_rental_requests'::regclass,'public.notifications'::regclass,'public.renter_notifications'::regclass] loop
    select string_agg(quote_ident(attname),',') into cols from pg_attribute where attrelid=tab and attnum>0 and not attisdropped;
    execute format('revoke insert,update,delete,truncate,trigger on %s from public,anon,authenticated',tab);
    execute format('revoke insert(%s),update(%s) on %s from public,anon,authenticated',cols,cols,tab);
    foreach client in array array['anon','authenticated'] loop
      if has_any_column_privilege(client,tab,'INSERT,UPDATE') or has_table_privilege(client,tab,'DELETE,TRUNCATE,TRIGGER') then
        raise exception 'Resolve inherited grants for % on %',client,tab;
      end if;
    end loop;
  end loop;
end $$;
drop policy if exists rental_requests_insert_renter on public.rental_requests;
drop policy if exists requests_insert_renter on public.rental_requests;
drop policy if exists requests_update_landlord_admin on public.rental_requests;
drop policy if exists requests_update_verified_landlord_admin on public.rental_requests;
drop policy if exists notifications_owner_all on public.notifications;
drop policy if exists renter_notifications_self on public.renter_notifications;
create policy bp_notice_owner on public.notifications for select to authenticated using(user_id=auth.uid());
create policy bp_notice_scope on public.notifications as restrictive for select to public using(user_id=auth.uid());
create policy bp_legacy_owner on public.renter_notifications for select to authenticated using(renter_id=auth.uid());
create policy bp_legacy_scope on public.renter_notifications as restrictive for select to public using(renter_id=auth.uid());
grant select on public.notifications,public.renter_notifications to authenticated;

-- Preserve the payment submission receipt without accepting client-authored
-- notices. One receipt per insert statement, including multi-bill payments.
-- 01 must confirm payments.tenancy_id/status and the bills category first.
create function public.bp_payment_receipt() returns trigger language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); submitted integer;
begin
  if actor is null then return null; end if;
  select count(*) into submitted from inserted_payments n join public.tenancies t on t.id=n.tenancy_id
    where t.renter_id=actor and n.status='pending';
  if submitted>0 then
    insert into public.notifications(id,user_id,category,title,body,is_read,created_at)
      values(gen_random_uuid(),actor,'bills','Payment submitted',submitted||' sent for landlord confirmation.',false,now());
  end if;
  return null;
end $$;
revoke all on function public.bp_payment_receipt() from public,anon,authenticated;
create trigger bp_payment_receipt after insert on public.payments referencing new table as inserted_payments
  for each statement execute function public.bp_payment_receipt();

-- Invoker helpers are private implementation details called inside trusted RPCs.
create function public.bp_visible(p public.properties) returns boolean language sql stable set search_path='' as $$
  select p.listing_status='published' and p.moderation_status in ('clear','flagged','correction_requested')
    and lower(btrim(p.city))='dapitan city' and p.map_location_set and nullif(btrim(p.barangay),'') is not null
    and p.latitude is not null and p.longitude is not null
    and exists(select from public.profiles u where u.id=p.landlord_id and u.role='landlord' and u.account_status='active')
    and coalesce((select a.status='approved' from public.landlord_verification_applications a
      where a.landlord_id=p.landlord_id order by a.submitted_at desc limit 1),false);
$$;
-- Maintenance always closes a room. Treat occupied/reserved as derived only
-- where supported by a recorded commitment; unexplained legacy flags fail closed.
create function public.bp_open(r public.rooms) returns boolean language sql volatile set search_path='' as $$
  select r.availability='available' or (r.availability in ('occupied','reserved') and exists(
    select from public.tenancies t where t.room_id=r.id and t.status in ('active','reserved')));
$$;
-- Group equal edges before measuring peak usage. An inclusive end releases
-- capacity on the next civil day; a null end never releases it.
create function public.bp_peak(p_room uuid,p_start date,p_end date)
returns table(people bigint,bookings bigint) language sql volatile set search_path='' as $$
  with leases as (
    select greatest(t.lease_start,p_start) starts,t.lease_end ends,t.occupant_count qty
    from public.tenancies t where t.room_id=p_room and t.status in ('active','reserved')
    and daterange(t.lease_start,t.lease_end,'[]') && daterange(p_start,p_end,'[]')
  ), edges as (
    select starts d,qty delta,1 n from leases union all select ends+1,-qty,-1 from leases where ends is not null
  ), usage as (
    select sum(delta) over w people,sum(n) over w bookings from edges window w as (order by d range unbounded preceding)
  ) select coalesce(max(people),0),coalesce(max(bookings),0) from usage;
$$;
create function public.bp_check_room(p_room uuid) returns void language plpgsql set search_path='' as $$
declare r public.rooms; peak record;
begin
  select * into strict r from public.rooms where id=p_room for update;
  select * into peak from public.bp_peak(p_room,null,null);
  if r.room_type is null or peak.people>r.max_capacity or (r.room_type='private_room' and peak.bookings>1) then
    raise exception 'Room capacity or private reservation conflict'; end if;
  if exists(select from public.tenancies a join public.tenancies b on a.room_id=b.room_id and a.renter_id=b.renter_id and a.id<b.id
    where a.room_id=p_room and a.status in ('reserved','active') and b.status in ('reserved','active')
    and daterange(a.lease_start,a.lease_end,'[]') && daterange(b.lease_start,b.lease_end,'[]'))
  then raise exception 'Renter already booked for this period'; end if;
end $$;
-- AFTER checks see the final state of multi-row statements. Touching the room
-- creates a write conflict even at repeatable read. The room trigger rechecks
-- every affected room, including the source on reassignment.
create function public.bp_room_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.property_id is distinct from old.property_id or new.id is distinct from old.id then raise exception 'Immutable room identity'; end if;
  if auth.uid() is not null and public.is_admin() is not true and
     (public.owns_property(new.property_id) is not true or public.is_verified_landlord() is not true)
    then raise exception 'Verified owner required'; end if;
  perform public.bp_check_room(new.id);
  return new;
end $$;
create trigger bp_guard_rooms after update of max_capacity,room_type,property_id,id on public.rooms
  for each row execute function public.bp_room_guard();
create function public.bp_tenancy_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare src uuid; dest uuid; k uuid; r public.rooms; owner uuid;
begin
  if tg_op<>'INSERT' then src:=old.room_id; end if;
  if tg_op<>'DELETE' then dest:=new.room_id; end if;
  for k in select distinct x from unnest(array[src,dest]) x where x is not null order by x loop
    update public.rooms set max_capacity=max_capacity where id=k returning * into strict r;
    if k=dest then
      if r.property_id is distinct from new.property_id then raise exception 'Room/property mismatch'; end if;
      if new.status in ('active','reserved') and (new.lease_start is null or (r.availability='maintenance' and
        (tg_op='INSERT' or src is distinct from dest or old.status is distinct from new.status or new.occupant_count>old.occupant_count
         or not (daterange(new.lease_start,new.lease_end,'[]') <@ daterange(old.lease_start,old.lease_end,'[]')))))
        then raise exception 'Missing start or room under maintenance'; end if;
    end if;
  end loop;
  if tg_op='DELETE' then return old; end if;
  select p.landlord_id into strict owner from public.properties p where p.id=new.property_id for share;
  if owner is distinct from new.landlord_id or (auth.uid() is not null and public.is_admin() is not true and
    (auth.uid() is distinct from owner or public.is_verified_landlord() is not true)) then raise exception 'Invalid owner'; end if;
  if tg_op='UPDATE' and (old.renter_id is distinct from new.renter_id or old.landlord_id is distinct from new.landlord_id
    or old.rental_request_id is distinct from new.rental_request_id) then raise exception 'Cannot relink a tenancy'; end if;
  if tg_op='INSERT' and new.rental_request_id is not null and not exists(select from public.rental_requests q
    where q.id=new.rental_request_id and q.renter_id=new.renter_id and q.room_id=new.room_id and q.status='approved'
    and q.occupant_count=new.occupant_count and q.requested_move_in=new.lease_start and q.proposed_monthly_rent=new.monthly_rent)
    then raise exception 'Request terms mismatch'; end if;
  return new;
end $$;
create trigger bp_guard_tenancies after insert or update or delete on public.tenancies for each row execute function public.bp_tenancy_guard();

create function public.boardpoint_available_rooms() returns table(room_id uuid) language sql security definer set search_path='' as $$
  select r.id from public.rooms r join public.properties p on p.id=r.property_id
  cross join lateral public.bp_peak(r.id,(now() at time zone 'Asia/Manila')::date,(now() at time zone 'Asia/Manila')::date) peak
  where exists(select from public.profiles me where me.id=auth.uid() and me.role='renter' and me.account_status='active')
    and public.bp_visible(p) and public.bp_open(r) and r.monthly_rent>0 and peak.people<r.max_capacity
    and (r.room_type<>'private_room' or peak.bookings=0);
$$;
create function public.boardpoint_request_names() returns table(request_id uuid,full_name text)
language sql stable security definer set search_path='' as $$
  select q.id,u.full_name::text from public.rental_requests q join public.profiles u on u.id=q.renter_id
  join public.rooms r on r.id=q.room_id join public.properties p on p.id=r.property_id
  where auth.uid()=p.landlord_id and public.is_verified_landlord();
$$;
create function public.boardpoint_read_notices(p_ids uuid[] default null,p_legacy_ids text[] default null)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
  if actor is null then raise exception 'Sign in required'; end if;
  update public.notifications set is_read=true,read_at=now() where user_id=actor and not is_read
    and ((p_ids is null and p_legacy_ids is null) or id=any(p_ids));
  update public.renter_notifications set is_read=true where renter_id=actor and not is_read
    and ((p_ids is null and p_legacy_ids is null) or id::text=any(p_legacy_ids));
end $$;
create function public.boardpoint_submit_request(p_room uuid,p_start date,p_rent numeric,p_count integer,p_message text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); r public.rooms; p public.properties; request_id uuid; peak record;
begin
  if not exists(select from public.profiles where id=actor and role='renter' and account_status='active')
    then raise exception 'Active renter account required'; end if;
  if p_start is null or not isfinite(p_start) or p_start<(now() at time zone 'Asia/Manila')::date or p_count is null
    or p_count<1 or length(p_message)>1000 then raise exception 'Invalid date, quantity or message'; end if;
  select * into strict r from public.rooms where id=p_room for update;
  select * into strict p from public.properties where id=r.property_id for share;
  if public.bp_visible(p) is not true or public.bp_open(r) is not true or p_rent is null or p_rent<=0 or p_rent>9999999999.99
     or p_rent is distinct from r.monthly_rent then raise exception 'Listing unavailable or rent changed'; end if;
  select * into peak from public.bp_peak(r.id,p_start,null);
  if peak.people+p_count>r.max_capacity or (r.room_type='private_room' and peak.bookings>0) then
    raise exception 'Insufficient capacity during this period'; end if;
  if exists(select from public.tenancies t where t.renter_id=actor and t.room_id=p_room and t.status in ('active','reserved')
    and (t.lease_end is null or t.lease_end>=p_start)) then raise exception 'Already booked'; end if;
  insert into public.rental_requests(room_id,renter_id,message,status,submitted_at,requested_move_in,proposed_monthly_rent,occupant_count)
    values(p_room,actor,coalesce(p_message,''),'pending',now(),p_start,p_rent,p_count) returning id into request_id;
  insert into public.notifications(id,user_id,category,title,body,related_table,related_id,is_read,created_at)
    values(gen_random_uuid(),p.landlord_id,'request','New rental request',concat_ws(' · ',p.name,r.label),'rental_requests',request_id,false,now());
  return request_id;
end $$;
create function public.boardpoint_withdraw_request(p_request uuid) returns uuid language plpgsql security definer set search_path='' as $$
begin
  update public.rental_requests set status='withdrawn',updated_at=now() where id=p_request and renter_id=auth.uid() and status='pending';
  if not found then raise exception 'Only your pending request can be withdrawn'; end if;
  return p_request;
end $$;
create function public.boardpoint_decide_request(p_request uuid,p_decision text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); q public.rental_requests; r public.rooms; p public.properties; tenancy uuid;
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
    update public.rental_requests set status='declined',decided_at=now(),updated_at=now() where id=q.id returning * into q;
  else
    if public.bp_visible(p) is not true or public.bp_open(r) is not true or q.proposed_monthly_rent is null
      or q.proposed_monthly_rent<=0 or q.proposed_monthly_rent is distinct from r.monthly_rent or q.occupant_count is null
      or q.requested_move_in is null or not isfinite(q.requested_move_in)
      or q.requested_move_in<(clock_timestamp() at time zone 'Asia/Manila')::date
      or not exists(select from public.profiles u where u.id=q.renter_id and u.role='renter' and u.account_status='active')
      then raise exception 'Listing or terms unavailable. Ask the renter to withdraw and resubmit.'; end if;
    update public.rental_requests set status='approved',decided_at=now(),updated_at=now() where id=q.id returning * into q;
    insert into public.tenancies(landlord_id,renter_id,property_id,room_id,rental_request_id,monthly_rent,status,lease_start,occupant_count)
      values(actor,q.renter_id,p.id,r.id,q.id,q.proposed_monthly_rent,'reserved',q.requested_move_in,q.occupant_count) returning id into tenancy;
  end if;
  insert into public.notifications(id,user_id,category,title,body,related_table,related_id,is_read,created_at)
    values(gen_random_uuid(),q.renter_id,'request','Rental request '||q.status::text,concat_ws(' · ',p.name,r.label),'rental_requests',q.id,false,now());
  return jsonb_build_object('request_id',q.id,'status',q.status,'tenancy_id',tenancy);
end $$;

-- One bill on actual activation, due on move-in. Like the app's monthBounds,
-- use the calendar month, clipped to the lease. No bill on reservation.
create function public.bp_first_bill(t public.tenancies) returns void language sql set search_path='' as $$
  insert into public.rent_bills(tenancy_id,property_id,room_id,bill_type,description,amount,amount_paid,due_date,billing_period_start,billing_period_end,status)
    values(t.id,t.property_id,t.room_id,'rent','Monthly rent',t.monthly_rent,0,t.move_in_at::date,
      greatest(t.lease_start,date_trunc('month',t.move_in_at)::date),
      least(t.lease_end,(date_trunc('month',t.move_in_at)+interval '1 month - 1 day')::date),'due');
$$;
create function public.boardpoint_register_tenant(p_property uuid,p_room uuid,p_email text,p_rent numeric,p_notes text,
  p_activate boolean,p_start date,p_end date,p_deposit numeric,p_count integer) returns uuid
language plpgsql security definer set search_path='' set timezone='Asia/Manila' as $$
declare actor uuid:=auth.uid(); renter uuid; t public.tenancies; r public.rooms; rent numeric;
begin
  if actor is null or public.is_verified_landlord() is not true or public.owns_property(p_property) is not true
    then raise exception 'Verified owner required'; end if;
  select * into r from public.rooms where id=p_room and property_id=p_property for update;
  if not found or public.bp_open(r) is not true then raise exception 'Available room required'; end if;
  if p_count is null or p_count<1 or p_count>r.max_capacity then raise exception 'Invalid party size for room capacity'; end if;
  perform 1 from public.properties where id=p_property and landlord_id=actor for share;
  if not found then raise exception 'Ownership changed'; end if;
  select u.id into renter from auth.users u join public.profiles f on f.id=u.id
    where lower(u.email)=lower(btrim(p_email)) and u.email_confirmed_at is not null and f.account_status='active' and f.role='renter';
  rent:=coalesce(p_rent,r.monthly_rent);
  if renter is null or rent is null or rent<=0 or rent>9999999999.99 or rent<>round(rent,2)
    or p_deposit<0 or p_deposit>9999999999.99 or p_deposit<>round(p_deposit,2)
    or p_activate is null or p_start is null or not isfinite(p_start) or not isfinite(p_end)
    or (p_activate and p_start>current_date) or (not p_activate and p_start<current_date)
    or p_end<p_start or p_end<current_date then
    raise exception 'Verify the registered renter email, rent, room and dates'; end if;
  insert into public.tenancies(landlord_id,renter_id,property_id,room_id,monthly_rent,status,lease_start,lease_end,security_deposit,notes,occupant_count,move_in_at)
    values(actor,renter,p_property,p_room,rent,case when p_activate then 'active'::public.tenancy_status else 'reserved'::public.tenancy_status end,
      p_start,p_end,coalesce(p_deposit,0),p_notes,p_count,case when p_activate then p_start end) returning * into t;
  if p_activate then perform public.bp_first_bill(t); end if;
  return t.id;
end $$;

create function public.boardpoint_update_tenancy(p_id uuid,p_expected public.tenancy_status,p_status public.tenancy_status,
  p_room uuid,p_start date,p_end date,p_rent numeric,p_deposit numeric,p_notes text,p_move_in date,p_move_out date,p_count integer)
returns uuid language plpgsql security definer set search_path='' set timezone='Asia/Manila' as $$
declare actor uuid:=auth.uid(); t public.tenancies; r public.rooms; activating boolean;
begin
  if actor is null or public.is_verified_landlord() is not true then raise exception 'Verified owner required'; end if;
  select * into t from public.tenancies where id=p_id and landlord_id=actor for update;
  if not found or t.status is distinct from p_expected or public.owns_property(t.property_id) is not true then
    raise exception 'Tenancy unavailable or changed. Refresh.'; end if;
  if p_status is null or not ((t.status='reserved' and p_status in ('reserved','active','terminated'))
    or (t.status='active' and p_status in ('active','ended'))) then raise exception 'Invalid tenancy transition'; end if;
  perform id from public.rooms where id in (t.room_id,p_room) order by id for update;
  select * into r from public.rooms where id=p_room and property_id=t.property_id;
  activating:=t.status='reserved' and p_status='active';
  if not found or (p_status in ('active','reserved') and (activating or p_room<>t.room_id) and public.bp_open(r) is not true)
    then raise exception 'Room unavailable'; end if;
  if p_count is null or p_count<1 or p_count>r.max_capacity then raise exception 'Invalid party size for room capacity'; end if;
  if p_status<>t.status and (p_count<>t.occupant_count or p_room<>t.room_id or p_start is distinct from t.lease_start) then
    raise exception 'Tenancy terms changed. Refresh and save revised terms separately.'; end if;
  -- A lapsed hold cannot be revived by clearing its end or changing the
  -- move-in date. Release it and agree new terms. A release is always allowed.
  if t.status='reserved' and p_status<>'terminated' and (t.lease_end<current_date or p_end<current_date
    or (p_start is distinct from t.lease_start and p_start<current_date)
    or (activating and t.lease_end is not null and (p_end is null or p_end>t.lease_end))) then
    raise exception 'Invalid reservation extension. Agree updated dates before move-in.'; end if;
  if p_start is null or not isfinite(p_start) or p_end<p_start or not isfinite(p_end)
    or p_rent is null or p_rent<=0 or p_rent>9999999999.99 or p_rent<>round(p_rent,2)
    or p_deposit is null or p_deposit<0 or p_deposit>9999999999.99 or p_deposit<>round(p_deposit,2)
    or (activating and (p_move_in is null or p_move_in>current_date or p_move_in<p_start or p_move_in>p_end))
    or (t.status='active' and (t.move_in_at::date<p_start or t.move_in_at::date>p_end))
    or (p_status='ended' and (p_move_out is null or p_move_out>current_date or p_move_out<t.move_in_at::date))
    then raise exception 'Invalid tenancy terms or move dates'; end if;
  update public.tenancies set room_id=p_room,status=p_status,occupant_count=p_count,monthly_rent=p_rent,security_deposit=p_deposit,
    notes=p_notes,lease_start=p_start,lease_end=p_end,updated_at=now(),
    move_in_at=case when activating then p_move_in else move_in_at end,
    move_out_at=case when p_status='ended' then p_move_out else move_out_at end
    where id=p_id returning * into t;
  if activating then perform public.bp_first_bill(t); end if;
  return t.id;
end $$;

revoke all on function public.bp_visible(public.properties),public.bp_open(public.rooms),public.bp_peak(uuid,date,date),
  public.bp_check_room(uuid),public.bp_room_guard(),public.bp_tenancy_guard(),public.bp_first_bill(public.tenancies)
  from public,anon,authenticated;
revoke all on function public.boardpoint_available_rooms(),public.boardpoint_request_names(),public.boardpoint_read_notices(uuid[],text[]),
  public.boardpoint_submit_request(uuid,date,numeric,integer,text),public.boardpoint_withdraw_request(uuid),
  public.boardpoint_decide_request(uuid,text),public.boardpoint_register_tenant(uuid,uuid,text,numeric,text,boolean,date,date,numeric,integer),
  public.boardpoint_update_tenancy(uuid,public.tenancy_status,public.tenancy_status,uuid,date,date,numeric,numeric,text,date,date,integer)
  from public,anon,authenticated;
grant execute on function public.boardpoint_available_rooms(),public.boardpoint_request_names(),public.boardpoint_read_notices(uuid[],text[]),
  public.boardpoint_submit_request(uuid,date,numeric,integer,text),public.boardpoint_withdraw_request(uuid),
  public.boardpoint_decide_request(uuid,text),public.boardpoint_register_tenant(uuid,uuid,text,numeric,text,boolean,date,date,numeric,integer),
  public.boardpoint_update_tenancy(uuid,public.tenancy_status,public.tenancy_status,uuid,date,date,numeric,numeric,text,date,date,integer)
  to authenticated;
commit;
