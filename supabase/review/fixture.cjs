// Synthetic contract only, loaded exclusively by disposable test clusters.
module.exports = `
create role authenticated; create role anon; create role service_role bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to anon,authenticated;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb);
create schema storage;
create table storage.objects(bucket_id text,name text);
create table verification_documents(application_id uuid,document_kind text,storage_path text,status text default 'pending');
create table admin_audit_logs(actor_id uuid,action text,target_type text,target_id uuid,target_label text,reason text,metadata jsonb);
create type app_role as enum ('renter','landlord','super_admin');
create type tenancy_status as enum ('reserved','active','ended','terminated');
create type rental_request_status as enum ('pending','approved','declined','withdrawn');
create type room_type as enum ('private_room','shared_room','bed_space');
create type room_availability as enum ('available','occupied','reserved','maintenance');
create type property_listing_status as enum ('draft','published','inactive','archived');
create type bill_status as enum ('due','partially_paid','paid','overdue','cancelled');
create type verification_status as enum ('pending','under_review','more_information_requested','approved','rejected');
create table profiles(id uuid primary key,role app_role,account_status text default 'active',full_name text,phone text,
 username text unique,emergency_contact_name text,emergency_contact_phone text,emergency_contact_relationship text);
create table landlord_verification_applications(id uuid primary key default gen_random_uuid(),landlord_id uuid,status verification_status,
 submitted_at timestamptz default now(),full_name text,email text,phone text,city text,address text,reviewer_notes text,
 reviewer_id uuid,reviewed_at timestamptz,updated_at timestamptz);
create function public.is_admin() returns boolean language sql security definer as $$select exists(select from public.profiles where id=auth.uid() and role='super_admin' and account_status='active')$$;
create function public.is_verified_landlord() returns boolean language sql security definer as $$select exists(select from public.profiles p where p.id=auth.uid() and role='landlord' and account_status='active' and (select status from public.landlord_verification_applications where landlord_id=p.id order by submitted_at desc limit 1)='approved')$$;
create table properties(id uuid primary key,landlord_id uuid references profiles,name text,listing_status property_listing_status,
 moderation_status text default 'clear' check(moderation_status in ('clear','flagged','correction_requested','hidden')),
 created_at timestamptz default now(),city text default 'Dapitan City',barangay text default 'Santa Cruz',latitude float8 default 8.65,longitude float8 default 123.42,map_location_set boolean default true);
create function public.owns_property(uuid) returns boolean language sql security definer as $$select exists(select from public.properties where id=$1 and landlord_id=auth.uid())$$;
create table rooms(id uuid primary key,property_id uuid references properties,label text,room_type room_type,max_capacity int not null default 1 check(max_capacity>0),availability room_availability,monthly_rent numeric,updated_at timestamptz);
create table rental_requests(id uuid primary key default gen_random_uuid(),room_id uuid not null references rooms,renter_id uuid references profiles,message text,status rental_request_status,submitted_at timestamptz default now(),decided_at timestamptz,updated_at timestamptz,requested_move_in date,proposed_monthly_rent numeric(12,2),landlord_response text);
create table tenancies(id uuid primary key default gen_random_uuid(),landlord_id uuid references profiles,property_id uuid references properties,room_id uuid not null references rooms,renter_id uuid references profiles,monthly_rent numeric,status tenancy_status,lease_start date,lease_end date check(lease_end>=lease_start),security_deposit numeric not null default 0,notes text,rental_request_id uuid unique references rental_requests,move_in_at timestamptz,move_out_at timestamptz,updated_at timestamptz,created_at timestamptz default now(),rent_due_day integer default 1);
create table rent_bills(id uuid primary key default gen_random_uuid(),tenancy_id uuid references tenancies,property_id uuid references properties,room_id uuid not null references rooms,bill_type text not null check(bill_type in ('rent','utility','other')),description text,amount numeric,amount_paid numeric,due_date date,billing_period_start date,billing_period_end date check(billing_period_end>=billing_period_start),status bill_status);
create table notifications(id uuid primary key,user_id uuid references profiles,category text,title text,body text,related_table text,related_id uuid,is_read boolean,created_at timestamptz,read_at timestamptz);
create table renter_notifications(id text,renter_id uuid references profiles,is_read boolean default false,primary key(renter_id,id));
create table renter_rental_requests(id text); create table renter_favorites(id text); create table saved_rooms(id uuid);
create table maintenance_tickets(id uuid); create table renter_maintenance_tickets(id text);
create table payments(id uuid default gen_random_uuid(),tenancy_id uuid references tenancies,status text); create table shared_expenses(id uuid);
grant all on all tables in schema public to anon,authenticated,service_role;
revoke update on profiles from anon,authenticated; grant update(phone) on profiles to authenticated;
grant update(status) on rental_requests,tenancies to authenticated;
alter table notifications enable row level security; alter table renter_notifications enable row level security;
create policy notifications_owner_all on notifications for all using(user_id=auth.uid());
create policy renter_notifications_self on renter_notifications for all using(renter_id=auth.uid());
alter table properties enable row level security; alter table rooms enable row level security;
create policy properties_select_visible on properties for select using(listing_status='published');
create policy properties_read_published_or_owner on properties for select using(listing_status='published' and moderation_status<>'hidden' or landlord_id=auth.uid());
create policy owner_update on properties for update using(landlord_id=auth.uid() or is_admin());
create policy rooms_select_visible on rooms for select using(true);
create policy rooms_read_visible_property on rooms for select using(exists(select from properties p where p.id=property_id));
create policy room_owner on rooms for update using(owns_property(property_id));
alter table rental_requests enable row level security; alter table tenancies enable row level security;
create policy read_requests on rental_requests for select using(true); create policy read_tenancies on tenancies for select using(true);
create policy requests_insert_renter on rental_requests for insert with check(renter_id=auth.uid());
create policy requests_update_landlord_admin on rental_requests for update using(true);
alter table landlord_verification_applications enable row level security;
create policy landlord_verification_insert_owner on landlord_verification_applications for insert with check(landlord_id=auth.uid() and status='pending' and reviewer_notes is null);
create policy verification_insert_owner on landlord_verification_applications for insert with check(landlord_id=auth.uid());
create policy fixture_verification_read on landlord_verification_applications for select using(landlord_id=auth.uid() or is_admin());
create policy fixture_loose_update on landlord_verification_applications for update using(true);
grant update(reviewer_id,submitted_at) on landlord_verification_applications to authenticated;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
`;
