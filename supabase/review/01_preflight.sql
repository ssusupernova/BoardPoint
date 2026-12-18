-- Owner-only, single read-only snapshot. Run before rollout and compare again
-- under a write freeze. Keep function bodies and ACLs private. No contact data.
with counts(name,expected,actual) as (values
 ('profiles',7,(select count(*) from public.profiles)),
 ('properties',2,(select count(*) from public.properties)),
 ('rooms',3,(select count(*) from public.rooms)),
 ('rental_requests',1,(select count(*) from public.rental_requests)),
 ('renter_rental_requests',2,(select count(*) from public.renter_rental_requests)),
 ('tenancies',0,(select count(*) from public.tenancies)),
 ('rent_bills',0,(select count(*) from public.rent_bills)),
 ('payments',0,(select count(*) from public.payments)),
 ('shared_expenses',0,(select count(*) from public.shared_expenses)),
 ('notifications',0,(select count(*) from public.notifications)),
 ('renter_notifications',1,(select count(*) from public.renter_notifications)),
 ('renter_favorites',5,(select count(*) from public.renter_favorites)),
 ('saved_rooms',0,(select count(*) from public.saved_rooms)),
 ('maintenance_tickets',0,(select count(*) from public.maintenance_tickets)),
 ('renter_maintenance_tickets',0,(select count(*) from public.renter_maintenance_tickets))
), tables as (
 select * from pg_class where relnamespace='public'::regnamespace and relkind in ('r','p','v','m')
), clients as (select * from pg_roles where rolname in ('anon','authenticated','service_role')),
leases as (
 select t.*, (to_jsonb(t)->>'occupant_count')::int qty from public.tenancies t
 where status in ('active','reserved')
), edges as (
 select room_id,coalesce(lease_start,'-infinity'::date) d,qty delta,1 n from leases
 union all select room_id,lease_end+1,-qty,-1 from leases where lease_end is not null
), peaks as (
 select room_id,d,sum(delta) over w people,sum(n) over w bookings from edges
 window w as (partition by room_id order by d range unbounded preceding)
), legacy as (
 select 'renter_rental_requests' source,to_jsonb(x) j from public.renter_rental_requests x
 union all select 'renter_notifications',to_jsonb(x) from public.renter_notifications x
 union all select 'renter_favorites',to_jsonb(x) from public.renter_favorites x
 union all select 'renter_maintenance_tickets',to_jsonb(x) from public.renter_maintenance_tickets x
), audit(section,item) as (
 select 'counts',to_jsonb(c)||jsonb_build_object('changed',actual<>expected) from counts c
 union all select 'legacy_keys',jsonb_build_array(source,j->'id',j->'renter_id',j->'room_id',j->'status',j->'category') from legacy
 union all select 'requests',jsonb_build_array(q.id,q.status,q.requested_move_in is null,
   q.proposed_monthly_rent is null or q.proposed_monthly_rent<=0,to_jsonb(q)->>'occupant_count',
   (select count(*) from public.tenancies t where t.rental_request_id=q.id)) from public.rental_requests q
 union all select 'duplicate_pending',to_jsonb(array_agg(id)) from public.rental_requests
   where status='pending' group by renter_id,room_id having count(*)>1
 union all select 'inventory',jsonb_build_array(r.id,r.room_type,r.availability,r.max_capacity,p.listing_status,p.moderation_status,
   (select count(*) from leases l where l.room_id=r.id)) from public.rooms r join public.properties p on p.id=r.property_id
 union all select 'invalid_tenancy',to_jsonb(t.id) from public.tenancies t
   left join public.rooms r on r.id=t.room_id left join public.properties p on p.id=t.property_id
   where r.id is null or r.property_id is distinct from t.property_id or p.landlord_id is distinct from t.landlord_id
   or t.lease_end<t.lease_start or (to_jsonb(t)->>'occupant_count') is null or t.lease_start is null
 union all select 'conflict',to_jsonb(u) from peaks u join public.rooms r on r.id=u.room_id
   where u.people>r.max_capacity or (r.room_type='private_room' and u.bookings>1)
 union all select 'duplicate_stay',jsonb_build_array(a.id,b.id) from leases a join leases b
   on a.id<b.id and a.room_id=b.room_id and a.renter_id=b.renter_id
   and daterange(a.lease_start,a.lease_end,'[]') && daterange(b.lease_start,b.lease_end,'[]')
 union all select 'columns',jsonb_build_array(table_name,column_name,udt_name,is_nullable,column_default)
   from information_schema.columns where table_schema='public'
 union all select 'enums',jsonb_build_array(t.typname,e.enumlabel) from pg_enum e join pg_type t on t.oid=e.enumtypid where t.typnamespace='public'::regnamespace
 union all select 'constraints',jsonb_build_array(c.relname,k.conname,pg_get_constraintdef(k.oid),k.convalidated)
   from tables c join pg_constraint k on k.conrelid=c.oid
 union all select 'indexes',to_jsonb(indexdef) from pg_indexes where schemaname='public'
 union all select 'policies',to_jsonb(p) from pg_policies p where schemaname='public'
 union all select 'triggers',to_jsonb(pg_get_triggerdef(t.oid)) from pg_trigger t where not t.tgisinternal
 union all select 'functions',jsonb_build_array(p.oid::regprocedure,p.prosecdef,p.proconfig,p.proacl,
   has_function_privilege('anon',p.oid,'execute'),has_function_privilege('authenticated',p.oid,'execute'),
   case when p.prosrc ~* 'tenancies|rental_requests|rooms|notifications|verification|profiles|rent_bills' then pg_get_functiondef(p.oid) end)
   from pg_proc p where p.pronamespace='public'::regnamespace and p.prokind='f'
 union all select 'table_acl',jsonb_build_array(c.relname,c.relrowsecurity,c.relforcerowsecurity,c.relacl,c.relowner::regrole)
   from tables c
 union all select 'column_acl',jsonb_build_array(c.relname,a.attname,a.attacl) from tables c join pg_attribute a on a.attrelid=c.oid where a.attacl is not null
 union all select 'effective',jsonb_build_array(r.rolname,c.relname,array_agg(priv)) from tables c cross join clients r
   cross join unnest(array['TRIGGER','TRUNCATE','REFERENCES','SELECT','INSERT','UPDATE','DELETE']) priv
   where has_table_privilege(r.oid,c.oid,priv) or case when priv in ('SELECT','INSERT','UPDATE','REFERENCES')
     then has_any_column_privilege(r.oid,c.oid,priv) else false end group by r.rolname,c.relname
 union all select 'inherits',jsonb_build_array(r.rolname,g.rolname,pg_has_role(r.oid,g.oid,'USAGE')) from clients r cross join pg_roles g where pg_has_role(r.oid,g.oid,'MEMBER')
 union all select 'defaults',to_jsonb(d) from pg_default_acl d where defaclnamespace in (0,'public'::regnamespace)
)
select section,jsonb_agg(item) as details from audit group by section order by section;
