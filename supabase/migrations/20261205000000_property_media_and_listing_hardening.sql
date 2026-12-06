-- BoardPoint: listing photo storage + property/room discovery indexes.
--
-- PROPOSED MIGRATION — review before applying. It is intentionally additive:
--   * creates the public `property-media` bucket used by the app;
--   * locks writes to each landlord's own folder;
--   * adds supporting indexes for the landlord and renter discovery queries.
--
-- It does not drop or rewrite existing table RLS policies. The hosted project
-- has drifted from the repo migrations (different listing columns and policy
-- names), so consolidating table policies from here could silently weaken
-- access rules. Reconcile table RLS separately against the live schema.

-- ---------------------------------------------------------------------------
-- Storage: listing photos
-- ---------------------------------------------------------------------------
-- Public because listing photos are non-sensitive and are served to renters on
-- published listings. Writes still require a verified landlord and the object
-- must live under `<auth.uid()>/...`.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-media',
  'property-media',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists property_media_read on storage.objects;
create policy property_media_read on storage.objects
for select using (bucket_id = 'property-media');

drop policy if exists property_media_insert_owner on storage.objects;
create policy property_media_insert_owner on storage.objects
for insert to authenticated with check (
  bucket_id = 'property-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.is_verified_landlord()
);

drop policy if exists property_media_update_owner on storage.objects;
create policy property_media_update_owner on storage.objects
for update to authenticated
using (
  bucket_id = 'property-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.is_verified_landlord()
)
with check (
  bucket_id = 'property-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.is_verified_landlord()
);

drop policy if exists property_media_delete_owner on storage.objects;
create policy property_media_delete_owner on storage.objects
for delete to authenticated using (
  bucket_id = 'property-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.is_verified_landlord()
);

-- ---------------------------------------------------------------------------
-- Discovery indexes
-- ---------------------------------------------------------------------------
-- Landlord dashboard lists a landlord's properties newest-first.
create index if not exists properties_landlord_created_idx
  on public.properties (landlord_id, created_at desc);

-- Public discovery filters published listings.
create index if not exists properties_listing_status_idx
  on public.properties (listing_status);

-- Rooms are always fetched per property (nested select).
create index if not exists rooms_property_idx
  on public.rooms (property_id);

-- Availability filters and room cards. The hosted schema exposes availability,
-- while older repo-built databases still use the legacy `status` column.
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'rooms'
      and column_name = 'availability'
  ) then
    execute 'create index if not exists rooms_availability_idx on public.rooms (availability)';
  end if;
end $$;

-- Deleting a room checks both dependent tables.
create index if not exists tenancies_room_idx
  on public.tenancies (room_id);

create index if not exists rental_requests_room_idx
  on public.rental_requests (room_id);
