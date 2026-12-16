-- REVIEW ONLY. Read-only inventory for the project owner. Do not run via migrations.
-- Compare the hosted schema to the app contract before approving 02. The historical
-- base migration is NOT a current schema dump. Stop for different names, enums,
-- exclusive end-date semantics, quantities, grants or additional booking writers.
begin read only;
select table_name, column_name, data_type, udt_name, is_nullable, column_default
from information_schema.columns where table_schema='public' and table_name in
 ('profiles','landlord_verification_applications','properties','rooms','rental_requests',
  'tenancies','renter_notifications','rent_bills','payments','shared_expenses',
  'expense_allocations','tenant_statements','statement_lines','statement_corrections',
  'maintenance_tickets','tenant_messages') order by table_name, ordinal_position;
select c.relname, c.relrowsecurity, k.conname, pg_get_constraintdef(k.oid)
from pg_class c left join pg_constraint k on k.conrelid=c.oid
where c.relnamespace='public'::regnamespace and c.relkind='r';
select * from pg_indexes where schemaname='public' and tablename in
 ('rooms','tenancies','rental_requests','renter_notifications','expense_allocations');
select * from pg_policies where schemaname='public';
select * from information_schema.role_table_grants where table_schema='public';
select * from information_schema.column_privileges where table_schema='public'
 and table_name in ('rental_requests','tenancies','renter_notifications','rooms','properties');
select tgrelid::regclass, pg_get_triggerdef(oid) from pg_trigger where not tgisinternal;
select oid::regprocedure, proacl, prosecdef, pg_get_functiondef(oid) from pg_proc
where pronamespace='public'::regnamespace and prokind='f' and
 (prosrc ~* 'tenancies|rental_requests|rooms|renter_notifications' or proname in ('is_admin','is_verified_landlord'));
select status, count(*) from public.tenancies group by status;
select status, count(*) from public.rental_requests group by status;
select room_type, availability, count(*) from public.rooms group by room_type, availability;
select listing_status, to_jsonb(p)->>'moderation_status' as moderation, count(*)
from public.properties p group by 1,2;
-- Similar names may be legitimate. Investigate IDs and addresses manually; never merge by name.
select landlord_id, lower(btrim(name)), count(*), array_agg(id order by created_at) as property_ids
from public.properties group by 1,2 having count(*)>1;
select property_id, lower(btrim(label)), array_agg(id) from public.rooms group by 1,2 having count(*)>1;
select renter_id, room_id, count(*) from public.rental_requests where status='pending'
group by 1,2 having count(*)>1;
select t.id from public.tenancies t left join public.rooms r on r.id=t.room_id
left join public.properties p on p.id=t.property_id where p.landlord_id is distinct from t.landlord_id
 or (t.room_id is not null and r.property_id is distinct from p.id)
 or (t.status='active' and t.room_id is null) or t.lease_end<=t.lease_start;
-- Verify an assigned pending TENANCY is a reservation; unattached pending rows
-- are inquiries. No pending rental_request consumes a bed. Validate the 1-person
-- legacy assumption with the owner before adding occupant_count.
with leases as (
 select t.*, coalesce((to_jsonb(t)->>'occupant_count')::int,1) as qty
 from public.tenancies t where status in ('active','pending') and room_id is not null
), edges as (
 select room_id, coalesce(lease_start,'-infinity'::date) d, qty delta, 1 n from leases
 union all select room_id,lease_end,-qty,-1 from leases where lease_end is not null
), usage as (
 select room_id,d,sum(delta) over w people,sum(n) over w bookings from edges
 window w as (partition by room_id order by d range unbounded preceding)
)
select distinct r.id,d,people,bookings,r.max_capacity from usage u join public.rooms r on r.id=u.room_id
where people>r.max_capacity or (r.room_type='private_room' and bookings>1);
select id from public.rooms where max_capacity is null or max_capacity<1;
select q.id, count(t.id) from public.rental_requests q left join public.tenancies t on t.rental_request_id=q.id
where q.status='approved' group by q.id having count(t.id)<>1;
rollback;
