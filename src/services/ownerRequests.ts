import { supabase } from '@/backend/config/supabase';
import type { LandlordProperty, NotificationRecord, RentalRequest, RentalRequestStatus } from './landlordData';
import { databaseNumber } from '@/utils/numeric';

const statuses: Record<string, RentalRequestStatus> = {
  pending: 'Pending', approved: 'Approved', declined: 'Declined', withdrawn: 'Withdrawn',
};

export function bookingError(error: { code?: string; message: string }) {
  return new Error(error.code === 'PGRST202' || error.code === '42883'
    ? 'Booking is unavailable until the database booking update is approved and installed.'
    : error.message);
}

/** Only names related to this landlord, even where profile RLS disallows direct reads. */
export async function loadOwnerRequests(properties: LandlordProperty[], owner: string): Promise<RentalRequest[]> {
  const rooms = new Map(properties.filter(p => p.landlordId === owner).flatMap(p =>
    p.rooms.map(room => [room.id, { room, propertyId: p.id }] as const)));
  if (!rooms.size) return [];
  const { data, error } = await supabase.from('rental_requests')
    .select('*').in('room_id', [...rooms.keys()]).order('submitted_at', { ascending: false });
  if (error) throw new Error(`Could not load rental requests: ${error.message}`);
  if (!data.length) return [];
  const names = await supabase.rpc('boardpoint_request_names');
  const byRequest = new Map<string, string>();
  if (names.error) {
    if (names.error.code !== 'PGRST202') throw bookingError(names.error);
    // Before the reviewed RPC is available, only use what profile RLS returns.
    const profiles = await supabase.from('profiles').select('id,full_name').in('id', data.map(r => r.renter_id));
    if (profiles.error) throw new Error(profiles.error.message);
    for (const r of data) byRequest.set(r.id, profiles.data.find(p => p.id === r.renter_id)?.full_name);
  } else {
    for (const row of names.data) byRequest.set(row.request_id, row.full_name);
  }
  return data.map(r => {
    const match = rooms.get(r.room_id);
    if (!match || !statuses[r.status]) throw new Error('Unknown request status or room. Refresh the requests list.');
    return {
      id: r.id, propertyId: match.propertyId, roomId: r.room_id, roomRefId: r.room_id,
      renterId: r.renter_id, renterName: byRequest.get(r.id) || 'Name unavailable',
      message: r.message, status: statuses[r.status], createdAt: r.submitted_at, decidedAt: r.decided_at,
      monthlyRent: match.room.rent,
      // Nullable for older submissions. Defined in the approval SQL.
      proposedRent: r.proposed_monthly_rent == null ? null : databaseNumber(r.proposed_monthly_rent),
      moveInDate: r.requested_move_in ?? null, occupantCount: r.occupant_count ?? null,
    };
  });
}

export async function decideOwnerRequest(id: string, decision: 'approve' | 'decline') {
  const { data, error } = await supabase.rpc('boardpoint_decide_request', { p_request: id, p_decision: decision });
  if (error) throw bookingError(error);
  if (data?.request_id !== id || data?.status !== (decision === 'approve' ? 'approved' : 'declined') ||
      (decision === 'approve' && !data.tenancy_id)) throw new Error('Decision not confirmed. Refresh requests.');
}

/** Request links are authoritative UUIDs, never parsed from user-supplied text. */
export async function loadRequestNotices(owner: string): Promise<NotificationRecord[]> {
  const { data, error } = await supabase.from('notifications')
    .select('id,title,body,created_at,is_read,related_id').eq('user_id', owner).eq('related_table','rental_requests')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load notifications: ${error.message}`);
  return data.flatMap(row => {
    if (!row.related_id) return [];
    return [{ id: row.id, kind: 'request', title: row.title, detail: row.body, at: row.created_at,
      read: row.is_read, link: { kind: 'request', requestId: row.related_id } }];
  });
}

export async function readRequestNotices(owner: string, notices: NotificationRecord[]) {
  const ids = notices.filter(n => !n.read && n.link?.kind === 'request').map(n => n.id);
  if (!ids.length) return;
  if (!owner) throw new Error('Sign in required.');
  const { error } = await supabase.rpc('boardpoint_read_notices', { p_ids: ids });
  if (error) throw bookingError(error);
}
