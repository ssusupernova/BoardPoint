-- Review separately, after 01 + 02. Require effective privileges, function ACLs,
-- default grants and verification/resubmission RPCs checked as in rollout.md.
begin;
set local lock_timeout='5s';
do $$ declare t regclass; cols text; client text; begin
  for t in select oid from pg_class where relnamespace='public'::regnamespace and relkind in ('r','p') loop
    select string_agg(quote_ident(attname),',') into cols from pg_attribute where attrelid=t and attnum>0 and not attisdropped;
    execute format('revoke truncate,trigger,references on %s from public,anon,authenticated',t);
    execute format('revoke insert,update,delete on %s from public,anon',t);
    if cols is not null then
      execute format('revoke references(%s) on %s from public,anon,authenticated',cols,t);
      execute format('revoke insert(%s),update(%s) on %s from public,anon',cols,cols,t);
    end if;
    foreach client in array array['authenticated','anon'] loop
      if has_table_privilege(client,t,'TRIGGER,TRUNCATE') or has_any_column_privilege(client,t,'REFERENCES')
        or (client='anon' and (has_table_privilege(client,t,'DELETE') or has_any_column_privilege(client,t,'INSERT,UPDATE')))
      then raise exception 'Review inherited grants: % on %',client,t; end if;
    end loop;
  end loop;
  -- Signup and recovery run through existing trusted functions, not profile INSERT.
  foreach t in array array['public.profiles'::regclass,'public.landlord_verification_applications'::regclass] loop
    select string_agg(quote_ident(attname),',') into cols from pg_attribute where attrelid=t and attnum>0 and not attisdropped;
    execute format('revoke insert,insert(%s) on %s from authenticated',cols,t);
    if has_any_column_privilege('authenticated',t,'INSERT') then raise exception 'Inherited insert on %',t; end if;
  end loop;
  if has_column_privilege('authenticated','public.profiles','role','UPDATE') or
     has_column_privilege('authenticated','public.profiles','account_status','UPDATE') then
    raise exception 'Unexpected protected profile grants'; end if;
end $$;
-- Preserve the existing profile column UPDATE allowlist. Verify server defaults
-- for submitted_at etc.; admin review/resubmission use trusted functions.
drop policy if exists verification_insert_owner on public.landlord_verification_applications;
grant insert(id,landlord_id,full_name,email,phone,city,address,status) on public.landlord_verification_applications to authenticated;
create policy bp_pending_verification on public.landlord_verification_applications as restrictive for insert to authenticated
  with check(landlord_id=auth.uid() and status='pending' and exists(select from public.profiles p
    where p.id=auth.uid() and p.role='landlord' and p.account_status='active'));
-- Keep the service signatures used by verificationBackend.ts and landlordVerification.ts.
-- Only trusted RPCs change review state. Remove column grants as well as table UPDATE.
drop policy if exists bp_verification_update on public.landlord_verification_applications;
revoke update on public.landlord_verification_applications from authenticated;
do $$ declare cols text; begin
  select string_agg(quote_ident(attname),',') into cols from pg_attribute
    where attrelid='public.landlord_verification_applications'::regclass and attnum>0 and not attisdropped;
  execute format('revoke update(%s) on public.landlord_verification_applications from authenticated',cols);
  if has_any_column_privilege('authenticated','public.landlord_verification_applications','UPDATE') then
    raise exception 'Resolve inherited verification UPDATE grants'; end if;
end $$;
-- Failed uploads may clean up their own pending application subject to existing RLS.
create policy bp_verification_cleanup on public.landlord_verification_applications as restrictive for delete to authenticated
  using(landlord_id=auth.uid() and status='pending');

create function public.bp_check_documents(p_application uuid,p_landlord uuid) returns void
language plpgsql set search_path='' as $$
begin
  if exists(select from (values ('id_front'),('id_back'),('selfie'),('proof_of_address')) required(kind)
    where not exists(select from public.verification_documents d join storage.objects o
      on o.bucket_id='verification-files' and o.name=d.storage_path
      where d.application_id=p_application and d.document_kind::text=required.kind
      and d.status in ('pending','accepted') and split_part(d.storage_path,'/',1)=p_landlord::text
      and split_part(d.storage_path,'/',2)=p_application::text)) then
    raise exception 'All required identity documents must be uploaded.';
  end if;
end $$;
revoke all on function public.bp_check_documents(uuid,uuid) from public,anon,authenticated;

create or replace function public.admin_review_landlord_verification(
  p_application_id uuid,p_decision text,p_reason text default null
) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); app public.landlord_verification_applications; reason_text text:=nullif(btrim(p_reason),'');
begin
  if actor is null or public.is_admin() is not true then raise exception 'Administrator access is required.'; end if;
  if p_decision is null or p_decision not in ('approved','rejected','more_information_requested') then
    raise exception 'Unsupported verification decision.'; end if;
  if p_decision<>'approved' and coalesce(length(reason_text),0)<8 then raise exception 'A reason of at least 8 characters is required.'; end if;
  select * into app from public.landlord_verification_applications where id=p_application_id
    and landlord_id<>actor and status in ('pending','under_review','more_information_requested') for update;
  if not found then raise exception 'Application unavailable or already decided.'; end if;
  if p_decision='approved' then perform public.bp_check_documents(app.id,app.landlord_id); end if;
  update public.landlord_verification_applications set status=p_decision::public.verification_status,
    reviewer_id=actor,reviewer_notes=reason_text,reviewed_at=case when p_decision='approved' then now() end,
    updated_at=now() where id=app.id;
  insert into public.admin_audit_logs(actor_id,action,target_type,target_id,target_label,reason,metadata)
    values(actor,'verification.'||p_decision,'verification_application',app.id,app.full_name,reason_text,jsonb_build_object('decision',p_decision));
end $$;

create or replace function public.resubmit_landlord_verification(
  p_application_id uuid,p_full_name text,p_email text,p_phone text,p_city text,p_address text
) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
  if actor is null or not exists(select from public.profiles where id=actor and role='landlord' and account_status='active')
    then raise exception 'Active landlord required.'; end if;
  perform 1 from public.landlord_verification_applications where id=p_application_id and landlord_id=actor
    and status='more_information_requested' for update;
  if not found then raise exception 'Application is not waiting for updated documents.'; end if;
  if exists(select from unnest(array[p_full_name,p_email,p_phone,p_city]) v where nullif(btrim(v),'') is null)
    then raise exception 'Complete the required landlord details.'; end if;
  perform public.bp_check_documents(p_application_id,actor);
  update public.landlord_verification_applications set full_name=btrim(p_full_name),email=lower(btrim(p_email)),
    phone=btrim(p_phone),city=btrim(p_city),address=btrim(coalesce(p_address,'')),status='pending',
    reviewer_id=null,reviewer_notes=null,reviewed_at=null,updated_at=now()
    where id=p_application_id and landlord_id=actor;
end $$;
revoke all on function public.admin_review_landlord_verification(uuid,text,text),
  public.resubmit_landlord_verification(uuid,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.admin_review_landlord_verification(uuid,text,text),
  public.resubmit_landlord_verification(uuid,text,text,text,text,text) to authenticated;

-- Keep the existing stronger read policies. Restrictive fences also apply when
-- other permissive policies would OR away their hidden-listing conditions.
drop policy if exists properties_select_visible on public.properties;
drop policy if exists rooms_select_visible on public.rooms;
create policy bp_property_scope on public.properties as restrictive for select to public using(
  landlord_id=auth.uid() or public.is_admin() or (listing_status='published' and moderation_status<>'hidden'));
create policy bp_room_scope on public.rooms as restrictive for select to public using(
  public.is_admin() or exists(select from public.properties p where p.id=property_id and
    (p.landlord_id=auth.uid() or (p.listing_status='published' and p.moderation_status<>'hidden'))));
create policy bp_property_parties on public.properties for select to authenticated using(landlord_id=auth.uid() or public.is_admin());
create policy bp_room_parties on public.rooms for select to authenticated using(public.owns_property(property_id) or public.is_admin());
create policy bp_request_parties on public.rental_requests as restrictive for select to public using(
  renter_id=auth.uid() or public.is_admin() or exists(select from public.rooms r where r.id=room_id and public.owns_property(r.property_id)));
create policy bp_tenancy_parties on public.tenancies as restrictive for select to public using(
  renter_id=auth.uid() or landlord_id=auth.uid() or public.is_admin());
-- A real administrator retains the normal RLS-authorized moderation path.
create function public.bp_protect_property() returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' and (new.landlord_id is distinct from old.landlord_id or new.id is distinct from old.id)
    then raise exception 'Owner transfer requires separate review'; end if;
  if current_user in ('authenticated','anon') and public.is_admin() is not true and
    ((tg_op='INSERT' and new.moderation_status is distinct from 'clear') or
     (tg_op='UPDATE' and new.moderation_status is distinct from old.moderation_status)) then
    raise exception 'Administrator moderation required'; end if;
  return new;
end $$;
revoke all on function public.bp_protect_property() from public,anon,authenticated;
create trigger bp_protect_property before insert or update on public.properties for each row execute function public.bp_protect_property();
-- No client property deletion path; archiving preserves child rows. Permit the
-- existing room delete path only where no request or tenancy can cascade.
revoke delete on public.properties from authenticated;
create policy bp_unused_room on public.rooms as restrictive for delete to authenticated using(
  not exists(select from public.rental_requests q where q.room_id=rooms.id)
  and not exists(select from public.tenancies t where t.room_id=rooms.id));
commit;
