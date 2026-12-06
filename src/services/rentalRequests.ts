/**
 * BoardPoint renter rental-request store.
 *
 * Holds the signed-in renter's marketplace requests/registrations in a small
 * observable store so the dashboard, room detail screen, the registration list
 * and the Verified Renter badge stay in sync.
 *
 * Scope is PER ACCOUNT: state is persisted under `rentalRequests.<userId>`, so
 * a brand-new sign-up starts empty (a renter who still needs to find a room).
 * The database table `renter_rental_requests` is the source of truth; the local
 * cache only avoids an empty flash while the first fetch is in flight.
 */

import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from '@/backend/config/supabase';
import type { RentalRequest, RentalRequestStatus } from '@/data/renter';
import { useAuthSession } from '@/services/auth';
import { pushNotification } from '@/services/notifications';
import { storageGet, storageSet } from '@/services/storage';
import { toISODate } from '@/utils/date';

let userId: string | null = null;
let boundUserId: string | null = null;
let requests: RentalRequest[] = [];
let hydratedFor: string | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): RentalRequest[] {
  return requests;
}

/** The account the store is currently bound to (null before/after sign-in). */
function getBoundUserId(): string | null {
  return boundUserId;
}

function storageKeyFor(id: string): string {
  return `rentalRequests.${id}`;
}

/**
 * Device-scoped ledger of requests mirrored from the landlord book. Persisted
 * separately from the per-account list so an outcome decided while a different
 * account was signed in is still merged in when the renter returns.
 */
const MIRROR_KEY = 'rentalRequests.mirror';

interface MirroredRequest {
  renterId: string;
  id: string;
  roomId: string;
  roomTitle: string;
  propertyName: string;
  address: string;
  monthlyRent: number;
  status: RentalRequestStatus;
  submittedAt: string;
  decidedAt?: string;
}

let mirrorLedger: MirroredRequest[] = [];

function toLocal(entry: MirroredRequest): RentalRequest {
  return {
    id: entry.id,
    roomId: entry.roomId,
    roomTitle: entry.roomTitle,
    propertyName: entry.propertyName,
    address: entry.address,
    monthlyRent: entry.monthlyRent,
    status: entry.status,
    submittedAt: entry.submittedAt,
    decidedAt: entry.decidedAt,
  };
}

/** Overlay this account's mirrored entries onto a list (by room). */
function mergeLedger(list: RentalRequest[], renterId: string): RentalRequest[] {
  const entries = mirrorLedger.filter((item) => item.renterId === renterId);
  if (entries.length === 0) return list;
  let next = list;
  for (const entry of entries) {
    const local = toLocal(entry);
    const index = next.findIndex((item) => item.roomId === entry.roomId);
    next =
      index >= 0
        ? next.map((item, i) => (i === index ? { ...item, ...local } : item))
        : [...next, local];
  }
  return next;
}

function loadMirrorLedger(raw: string | null): void {
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw) as MirroredRequest[];
    if (Array.isArray(parsed)) mirrorLedger = parsed;
  } catch {
    // Ignore malformed cache; the landlord book stays the source of truth.
  }
}

function setRequests(next: RentalRequest[]): void {
  requests = next;
  emit();
}

/** Bind the store to an account, resetting when the signed-in user changes. */
async function bind(nextUserId: string | null): Promise<void> {
  if (nextUserId === null) {
    if (userId !== null) {
      userId = null;
      boundUserId = null;
      hydratedFor = null;
      setRequests([]);
    }
    return;
  }
  if (hydratedFor === nextUserId) return;

  userId = nextUserId;
  boundUserId = nextUserId;
  hydratedFor = nextUserId;

  // Start empty for a new account so no demo request is ever shown.
  setRequests([]);

  const [raw, rawMirror] = await Promise.all([
    storageGet(storageKeyFor(nextUserId)),
    storageGet(MIRROR_KEY),
  ]);
  loadMirrorLedger(rawMirror);

  let base: RentalRequest[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as RentalRequest[];
      if (Array.isArray(parsed)) base = parsed;
    } catch {
      // Ignore malformed cache; the database fetch below is authoritative.
    }
  }
  base = mergeLedger(base, nextUserId);

  const { data, error } = await supabase
    .from('renter_rental_requests')
    .select(
      'id, room_id, room_title, property_name, address, monthly_rent, status, submitted_at, decided_at',
    )
    .eq('renter_id', nextUserId)
    .order('submitted_at', { ascending: false });
  if (!error && data) {
    const remote = data.map((row) => ({
      id: row.id,
      roomId: row.room_id,
      roomTitle: row.room_title,
      propertyName: row.property_name,
      address: row.address ?? '',
      monthlyRent: Number(row.monthly_rent),
      status:
        row.status === 'confirmed'
          ? ('Confirmed' as const)
          : row.status === 'declined'
            ? ('Declined' as const)
            : ('Pending' as const),
      submittedAt: row.submitted_at,
      decidedAt: row.decided_at ?? undefined,
    }));
    setRequests(remote);
  } else {
    setRequests(base);
  }
}

/** Re-arm the mock approval for any request still pending after a reload. */
function resumePending(): void {
  // Pending requests now wait for a real landlord decision in Supabase.
}

/**
 * Subscribe to the signed-in renter's full request list. Mounted by the renter
 * screens, so it also drives per-account rebinding on sign-in / sign-out.
 */
export function useRentalRequests(): RentalRequest[] {
  const { session } = useAuthSession();
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const id = session?.user.id ?? null;
  useEffect(() => {
    void bind(id).then(resumePending);
  }, [id]);

  return snapshot;
}

/**
 * Like `useRentalRequests`, but also reports whether the store has bound to the
 * signed-in account yet. Screens that branch on "does this renter have a room"
 * use this to avoid flashing the wrong state before storage loads.
 */
export function useRentalRequestsState(): { requests: RentalRequest[]; ready: boolean } {
  const { session } = useAuthSession();
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const bound = useSyncExternalStore(subscribe, getBoundUserId, getBoundUserId);
  const id = session?.user.id ?? null;
  useEffect(() => {
    void bind(id).then(resumePending);
  }, [id]);

  return { requests: snapshot, ready: id !== null && bound === id };
}

/* -------------------------------------------------------------------- queries */

/** The request for a room, if any (a room can only be requested once). */
export function requestFor(
  list: RentalRequest[],
  roomId: string
): RentalRequest | undefined {
  return list.find((request) => request.roomId === roomId);
}

export type RequestState = 'none' | 'pending' | 'confirmed' | 'declined';

/** Coarse state for a room, used to pick the detail-screen call to action. */
export function requestStateFor(list: RentalRequest[], roomId: string): RequestState {
  const request = requestFor(list, roomId);
  if (!request) return 'none';
  switch (request.status) {
    case 'Confirmed':
      return 'confirmed';
    case 'Declined':
      return 'declined';
    default:
      return 'pending';
  }
}

/** Subscribe to a single room's request state. */
export function useRoomRequestState(roomId: string): RequestState {
  const list = useRentalRequests();
  return requestStateFor(list, roomId);
}

/** Subscribe to a single room's request record. */
export function useRoomRequest(roomId: string): RentalRequest | undefined {
  const list = useRentalRequests();
  return requestFor(list, roomId);
}

/** A renter has a room once they hold at least one confirmed registration. */
export function isVerifiedRenter(list: RentalRequest[]): boolean {
  return list.some((request) => request.status === 'Confirmed');
}

/** Subscribe to the renter's verified/has-room status. */
export function useIsVerifiedRenter(): boolean {
  const list = useRentalRequests();
  return isVerifiedRenter(list);
}

/** The active (non-declined) requests, newest first — the registrations list. */
export function activeRequests(list: RentalRequest[]): RentalRequest[] {
  return list
    .filter((request) => request.status !== 'Declined')
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

/* ------------------------------------------------------------------ mutations */

export interface RentalRequestInput {
  roomId: string;
  roomTitle: string;
  propertyName: string;
  address: string;
  monthlyRent: number;
}

async function persist(): Promise<void> {
  if (!userId) return;
  await storageSet(storageKeyFor(userId), JSON.stringify(requests));
}

<<<<<<< HEAD
function acceptanceTimestamp(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${date.getDate()} ${MONTH_ABBRS[date.getMonth()]} ?? ${hour12}:${minutes} ${period}`;
}

function acceptanceNotification(request: RentalRequest, decidedAt: string): AppNotification {
  return {
    id: `notif-accepted-${request.id}`,
    category: 'rent',
    day: 'today',
    timestampLabel: acceptanceTimestamp(new Date()),
    title: 'Rental request accepted',
    description: `Your request for ${request.roomTitle} at ${request.propertyName} was accepted. Welcome home!`,
    statusLabel: 'Confirmed',
    read: false,
  };
}

/**
 * Move a pending request to Confirmed (the mock landlord approving it) and drop
 * an acceptance notification into the alerts feed. No-op for already-decided
 * requests so the timer and the persisted state can't double-fire.
 */
async function confirmRequest(id: string): Promise<void> {
  const target = requests.find((request) => request.id === id);
  if (!target || target.status !== 'Pending') return;

  const decidedAt = toISODate(new Date());
  const decided: RentalRequest = { ...target, status: 'Confirmed', decidedAt };
  setRequests(requests.map((request) => (request.id === id ? decided : request)));
  await Promise.all([
    persist(),
    addNotification(acceptanceNotification(decided, decidedAt)),
  ]);
}

/** Schedule the mock approval for a pending request (idempotent per id). */
function scheduleConfirm(id: string): void {
  if (confirmTimers.has(id)) return;
  const timer = setTimeout(() => {
    confirmTimers.delete(id);
    void confirmRequest(id);
  }, AUTO_ACCEPT_MS);
  confirmTimers.set(id, timer);
}

=======
>>>>>>> momay
/**
 * Submit a rental request for a room. If the room already has an active
 * request (pending or confirmed) it is returned unchanged so the action is
 * idempotent from the UI's perspective.
 */
export async function submitRentalRequest(
  input: RentalRequestInput
): Promise<RentalRequest> {
  const existing = requestFor(requests, input.roomId);
  if (existing && existing.status !== 'Declined') return existing;

  const request: RentalRequest = {
    id: `req-${Date.now()}`,
    roomId: input.roomId,
    roomTitle: input.roomTitle,
    propertyName: input.propertyName,
    address: input.address,
    monthlyRent: input.monthlyRent,
    status: 'Pending' satisfies RentalRequestStatus,
    submittedAt: toISODate(new Date()),
  };

  setRequests([...requests.filter((entry) => entry.roomId !== input.roomId), request]);
  await persist();
  if (userId) {
    const { error } = await supabase
      .from('renter_rental_requests')
      .upsert({
        id: request.id,
        renter_id: userId,
        room_id: request.roomId,
        room_title: request.roomTitle,
        property_name: request.propertyName,
        address: request.address,
        monthly_rent: request.monthlyRent,
        status: 'pending',
        submitted_at: request.submittedAt,
        decided_at: null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'renter_id,id' });
    if (error) throw error;
  }
  try {
    await pushNotification({
      category: 'rent',
      title: 'Rental request submitted',
      description: `Your request for ${request.propertyName} · ${request.roomTitle} is pending review.`,
      statusLabel: 'Pending',
    });
  } catch {
    // Notifications are best-effort; the request itself was saved.
  }
  return request;
}

export interface MirrorRentalRequestInput {
  renterId: string;
  /** Landlord-book request id — reused as the local record id. */
  requestId: string;
  /** Marketplace listing id (`RenterRoom.id`), stored as the local roomId. */
  roomId: string;
  roomTitle: string;
  propertyName: string;
<<<<<<< HEAD
  address: string;
=======
  address?: string;
>>>>>>> momay
  monthlyRent: number;
  status: RentalRequestStatus;
  /** Date-only (yyyy-mm-dd) the request was submitted. */
  submittedAt: string;
  /** Date-only (yyyy-mm-dd) the landlord decided, if already decided. */
  decidedAt?: string;
}

/**
 * Bridge: upsert a landlord-book rental request into this device's renter
 * store. The entry lands in the mirror ledger (persisted, all accounts) and,
 * when the matching renter is signed in right now, in their live list too.
 * Best-effort — storage failures never throw back into the landlord mutation
 * that calls it, because the landlord book remains the source of truth.
 */
export async function mirrorRentalRequest(input: MirrorRentalRequestInput): Promise<void> {
  const entry: MirroredRequest = {
    renterId: input.renterId,
    id: input.requestId,
    roomId: input.roomId,
    roomTitle: input.roomTitle,
    propertyName: input.propertyName,
<<<<<<< HEAD
    address: input.address,
=======
    address: input.address ?? '',
>>>>>>> momay
    monthlyRent: input.monthlyRent,
    status: input.status,
    submittedAt: input.submittedAt,
    decidedAt: input.decidedAt,
  };
  mirrorLedger = [
    entry,
    ...mirrorLedger.filter(
      (item) => !(item.renterId === input.renterId && item.roomId === input.roomId)
    ),
  ];

  const isCurrentAccount = boundUserId === input.renterId;
  if (isCurrentAccount) {
    const local = toLocal(entry);
    const index = requests.findIndex((item) => item.roomId === input.roomId);
    setRequests(
      index >= 0
        ? requests.map((item, i) => (i === index ? { ...item, ...local } : item))
        : [...requests, local]
    );
  }

  try {
    await storageSet(MIRROR_KEY, JSON.stringify(mirrorLedger));
    if (isCurrentAccount) await persist();
  } catch {
    // Best-effort mirror; future binds re-merge whatever made it to storage.
  }
  const status =
    input.status === 'Confirmed'
      ? 'confirmed'
      : input.status === 'Declined'
        ? 'declined'
        : 'pending';
  const { error } = await supabase
    .from('renter_rental_requests')
    .upsert({
      id: input.requestId,
      renter_id: input.renterId,
      room_id: input.roomId,
      room_title: input.roomTitle,
      property_name: input.propertyName,
      address: input.address ?? '',
      monthly_rent: input.monthlyRent,
      status,
      submitted_at: input.submittedAt,
      decided_at: input.decidedAt ?? null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'renter_id,id' });
  if (error) throw error;
}

/** Withdraw a pending request. Confirmed registrations can't be withdrawn here. */
export async function cancelRentalRequest(id: string): Promise<void> {
  setRequests(
    requests.filter((request) => request.id !== id || request.status === 'Confirmed')
  );
  if (boundUserId) {
    const kept = mirrorLedger.filter(
      (item) => !(item.renterId === boundUserId && item.id === id)
    );
    if (kept.length !== mirrorLedger.length) {
      mirrorLedger = kept;
      try {
        await storageSet(MIRROR_KEY, JSON.stringify(mirrorLedger));
      } catch {
        // Ledger prune is best-effort; the local list is already updated.
      }
    }
  }
  await persist();
  if (boundUserId) {
    const { error } = await supabase
      .from('renter_rental_requests')
      .delete()
      .eq('renter_id', boundUserId)
      .eq('id', id);
    if (error) throw error;
  }
}
