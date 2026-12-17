import { useCallback, useSyncExternalStore } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/backend/config/supabase';
import type { RentalRequest } from '@/data/renter';
import { getAuthState, onAccountChange, useAuthSession } from './auth';
import { bookingError } from './ownerRequests';
import { fetchRoomListing } from './renterListings';
import { manilaDate, parseISODate } from '@/utils/date';
import { databaseNumber, parseCount } from '@/utils/numeric';

type Snapshot = { owner: string | null; requests: RentalRequest[]; ready: boolean; error: string | null };
const empty: Snapshot = { owner: null, requests: [], ready: false, error: null };
let state = empty;
let revision = 0;
const listeners = new Set<() => void>();
const getSnapshot = () => state;
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function publish(snapshot: Snapshot) {
  state = snapshot;
  listeners.forEach(listener => listener());
}
onAccountChange(() => { revision++; publish(empty); });

function renterId() {
  const user = getAuthState().session?.user;
  return user?.role === 'renter' ? user.id : null;
}

async function refresh() {
  const owner = renterId();
  if (!owner) return;
  const current = ++revision;
  try {
    const { data, error } = await supabase.from('rental_requests')
      .select('*, rooms(id, label, monthly_rent, properties(name, address)), tenancies(status,lease_end,room_id)')
      .eq('renter_id', owner).neq('status', 'withdrawn').order('submitted_at', { ascending: false });
    if (error) throw new Error(error.message);
    const requests = data.map((row): RentalRequest => {
      const room = Array.isArray(row.rooms) ? row.rooms[0] : row.rooms;
      const property = Array.isArray(room?.properties) ? room.properties[0] : room?.properties;
      const rent = row.proposed_monthly_rent;
      const stay = Array.isArray(row.tenancies) ? row.tenancies[0] : row.tenancies;
      if (!['pending','approved','declined'].includes(row.status)) throw new Error('Unknown request status.');
      return {
        id: row.id, roomId: row.room_id, roomTitle: room?.label || 'Room unavailable',
        propertyName: property?.name || 'Listing unavailable', address: property?.address ?? '',
        monthlyRent: rent == null ? null : databaseNumber(rent),
        incomplete: !row.requested_move_in || row.requested_move_in < manilaDate() || !(Number(rent) > 0) ||
          !row.occupant_count || (room != null && Number(rent) !== Number(room.monthly_rent)),
        released: !!stay && (stay.room_id !== row.room_id || ['ended', 'terminated'].includes(stay.status) ||
          (!!stay.lease_end && stay.lease_end < manilaDate())),
        status: row.status === 'approved' ? 'Confirmed' : row.status === 'declined' ? 'Declined' : 'Pending',
        submittedAt: manilaDate(row.submitted_at), decidedAt: row.decided_at ? manilaDate(row.decided_at) : undefined,
      };
    });
    if (revision === current && owner === renterId()) publish({ owner, requests, ready: true, error: null });
  } catch (cause) {
    if (revision === current && owner === renterId()) publish({ owner, ready: false, requests: [],
      error: cause instanceof Error ? cause.message : 'Unable to load requests.' });
  }
}

export function useRentalRequestsState() {
  const { session } = useAuthSession();
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const id = session?.user.id;
  useFocusEffect(useCallback(() => {
    if (!id) return;
    void refresh();
    const timer = setInterval(() => void refresh(), 30000);
    return () => clearInterval(timer);
  }, [id]));
  return { ...(snapshot.owner === id ? snapshot : empty), reload: refresh };
}

export function useRentalRequests() { return useRentalRequestsState().requests; }
export function requestFor(list: RentalRequest[], roomId: string) { return list.find(r => r.roomId === roomId && !r.released); }
export function useRoomRequest(roomId: string) { return requestFor(useRentalRequests(), roomId); }
export type RequestState = 'none' | 'pending' | 'confirmed' | 'declined';
export function requestStateFor(list: RentalRequest[], roomId: string): RequestState {
  const request = requestFor(list, roomId);
  return request ? request.status.toLowerCase() as RequestState : 'none';
}
export function useRoomRequestState(roomId: string) { return requestStateFor(useRentalRequests(), roomId); }
export function isVerifiedRenter(list: RentalRequest[]) { return list.some(r => r.status === 'Confirmed' && !r.released); }
export function useIsVerifiedRenter() { return isVerifiedRenter(useRentalRequests()); }
export function activeRequests(list: RentalRequest[]) { return list.filter(r => r.status !== 'Declined' && !r.released); }

const inFlight = new Set<string>();
export async function submitRentalRequest(input: {
  roomId: string; moveInDate: string; monthlyRent: number; occupants: string; message: string;
}) {
  const owner = renterId();
  if (!owner) throw new Error('Sign in as a renter to submit a request.');
  const key = `${owner}:${input.roomId}`;
  if (inFlight.has(key)) throw new Error('This request is being submitted.');
  if (!parseISODate(input.moveInDate) || input.moveInDate < manilaDate()) throw new Error('Select today or a future move-in date.');
  inFlight.add(key);
  try {
    const room = await fetchRoomListing(input.roomId);
    if (!room || !room.maxCapacity || room.price !== input.monthlyRent) throw new Error('This listing changed. Reopen the room and check the rent.');
    const occupants = parseCount(input.occupants, room.maxCapacity);
    if (!occupants) throw new Error(`Enter 1 to ${room.maxCapacity} occupants.`);
    if (owner !== renterId()) throw new Error('Account changed.');
    const { data, error } = await supabase.rpc('boardpoint_submit_request', {
      p_room: room.id, p_start: input.moveInDate, p_rent: room.price, p_count: occupants, p_message: input.message.trim(),
    });
    if (error) throw bookingError(error);
    if (!data || owner !== renterId()) throw new Error('Request was not confirmed. Refresh My Requests.');
    await refresh();
    return String(data);
  } finally { inFlight.delete(key); }
}

export async function cancelRentalRequest(id: string) {
  if (!renterId()) throw new Error('Sign in as a renter.');
  const { data, error } = await supabase.rpc('boardpoint_withdraw_request', { p_request: id });
  if (error) throw bookingError(error);
  if (data !== id) throw new Error('Could not withdraw this request.');
  await refresh();
}
