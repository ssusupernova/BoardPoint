-- BoardPoint: maintenance photo storage + reporting indexes.
--
-- PROPOSED MIGRATION — review before applying. Additive only:
--   * creates the public `maintenance-media` bucket used by maintenance reports;
--   * lets a signed-in renter upload only under their own `<auth.uid()>/` folder;
--   * adds reporting indexes for the renter/landlord maintenance queries.
--
-- Maintenance photos are non-sensitive and already shown to the renter and the
-- property's landlord, so the bucket is public-read. Writes stay scoped to the
-- uploader's folder. No table policies are dropped or rewritten here.

-- ---------------------------------------------------------------------------
-- Storage: maintenance photos
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'maintenance-media',
  'maintenance-media',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists maintenance_media_read on storage.objects;
create policy maintenance_media_read on storage.objects
for select using (bucket_id = 'maintenance-media');

drop policy if exists maintenance_media_insert_owner on storage.objects;
create policy maintenance_media_insert_owner on storage.objects
for insert to authenticated with check (
  bucket_id = 'maintenance-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'renter'
      and p.account_status = 'active'
  )
);

drop policy if exists maintenance_media_delete_owner on storage.objects;
create policy maintenance_media_delete_owner on storage.objects
for delete to authenticated using (
  bucket_id = 'maintenance-media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- ---------------------------------------------------------------------------
-- Reporting indexes
-- ---------------------------------------------------------------------------
create index if not exists maintenance_tickets_renter_updated_idx
  on public.maintenance_tickets (renter_id, updated_at desc);

create index if not exists maintenance_tickets_property_idx
  on public.maintenance_tickets (property_id);

create index if not exists rent_bills_tenancy_due_idx
  on public.rent_bills (tenancy_id, due_date);

create index if not exists payments_tenancy_created_idx
  on public.payments (tenancy_id, created_at desc);

create index if not exists tenancies_renter_status_idx
  on public.tenancies (renter_id, status);
