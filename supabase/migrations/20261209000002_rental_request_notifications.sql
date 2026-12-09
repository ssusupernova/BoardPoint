-- REVIEW REQUIRED. Do NOT run without explicit approval.
-- Purpose: deliver rental-request notifications to the renter when a landlord
-- approves/rejects (and optionally when submitted), without relying on the
-- landlord's client session. Uses existing public.renter_notifications.
--
-- Blockers/notes (must be resolved before applying):
-- 1) renter_rental_requests RLS currently allows only renter self-access
--    (renter_id = auth.uid()); landlord mirror upserts from the client are
--    blocked for cross-user rows. This trigger fires only when a row is
--    inserted/updated successfully (e.g. by renter submit or by a privileged
--    server-side path/RPC). A companion SECURITY DEFINER RPC for landlord
--    decisions is recommended (see below).
-- 2) No new notifications table/bucket is created.
-- 3) Deterministic IDs + ON CONFLICT prevent duplicates.

create or replace function public.notify_renter_on_rental_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_description text;
  v_status_label text;
  v_id text;
begin
  if tg_op = 'INSERT' then
    v_status_label := 'Pending';
    v_title := 'Rental request submitted';
    v_description := 'Your request for ' || coalesce(new.property_name,'a property') || ' - ' || coalesce(new.room_title,'room') || ' is pending review.';
    v_id := 'request-' || new.id || '-submitted';
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'confirmed' then
      v_status_label := 'Confirmed';
      v_title := 'Request approved';
      v_description := 'Your request for ' || coalesce(new.property_name,'a property') || ' - ' || coalesce(new.room_title,'room') || ' was approved.';
      v_id := 'request-' || new.id || '-confirmed';
    elsif new.status = 'declined' then
      v_status_label := 'Declined';
      v_title := 'Request declined';
      v_description := 'Your request for ' || coalesce(new.property_name,'a property') || ' - ' || coalesce(new.room_title,'room') || ' was declined.';
      v_id := 'request-' || new.id || '-declined';
    else
      return new;
    end if;
  else
    return new;
  end if;

  insert into public.renter_notifications (
    id, renter_id, category, day, timestamp_label, title, description, status_label, is_read, created_at
  ) values (
    v_id,
    new.renter_id,
    'request',
    'today',
    to_char(now(), 'FMDD Mon - HH12:MI AM'),
    v_title,
    v_description,
    v_status_label,
    false,
    now()
  )
  on conflict (renter_id, id) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_notify_renter_on_rental_request on public.renter_rental_requests;
create trigger trg_notify_renter_on_rental_request
after insert or update of status on public.renter_rental_requests
for each row execute function public.notify_renter_on_rental_request();

-- Companion RPC (recommended) so a landlord can record a decision and notify the
-- renter atomically without opening renter_rental_requests RLS cross-user.
-- This requires validating landlord ownership of the room/property inside the
-- function before applying; ownership join depends on canonical rental_requests/
-- rooms/properties schema. DRAFT ONLY - confirm joins against production schema.
-- create or replace function public.decide_rental_request(p_request_id text, p_status text, p_decided_at date)
-- returns void language plpgsql security definer set search_path = public as $$
-- begin
--   -- TODO: assert auth.uid() owns the related property/room; then:
--   update public.renter_rental_requests
--     set status = p_status, decided_at = p_decided_at, updated_at = now()
--   where id = p_request_id;
-- end; $$;
