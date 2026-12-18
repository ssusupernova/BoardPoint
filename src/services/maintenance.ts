/**
 * BoardPoint maintenance service.
 *
 * Reports are written to `public.maintenance_tickets` for the signed-in renter
 * and their active tenancy. Photos are uploaded to the public
 * `maintenance-media` bucket; only the object path is stored in the database.
 */

import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { supabase } from '@/backend/config/supabase';
import type { MaintenanceTicket, TenantStatus } from '@/data/types';
import { useAuthSession } from '@/services/auth';
import { manilaDate, toISODate } from '@/utils/date';

export const MAINTENANCE_MEDIA_BUCKET = 'maintenance-media';
export const MAX_MAINTENANCE_PHOTO_BYTES = 8 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface MaintenancePhoto {
  base64: string;
  mimeType?: string | null;
  fileName?: string | null;
}

export interface MaintenanceInput {
  title: string;
  category: string;
  detail: string;
  photo?: MaintenancePhoto;
}

interface DbMaintenanceRow {
  id: string;
  property_id: string;
  room_id: string | null;
  tenancy_id: string | null;
  renter_id: string | null;
  category: string;
  details: string;
  photo_paths: string[] | null;
  status: string;
  landlord_response: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

interface ActiveTenancyRef {
  id: string;
  property_id: string;
  room_id: string | null;
}

function statusFromDb(status: string): TenantStatus {
  switch (status) {
    case 'completed':
      return 'Completed';
    case 'in_progress':
      return 'In progress';
    case 'rejected':
      return 'Rejected';
    default:
      return 'Scheduled';
  }
}

function splitTitle(details: string): { title: string; detail: string } {
  const normalized = details.trim();
  if (!normalized) return { title: 'Maintenance request', detail: '' };
  const [first, ...rest] = normalized.split('\n');
  if (rest.length === 0) {
    return { title: first.trim().slice(0, 80) || 'Maintenance request', detail: normalized };
  }
  return { title: first.trim().slice(0, 80) || 'Maintenance request', detail: rest.join('\n').trim() };
}

function photoUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  const { data } = supabase.storage.from(MAINTENANCE_MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

function mapRow(row: DbMaintenanceRow): MaintenanceTicket {
  const { title, detail } = splitTitle(row.details ?? '');
  return {
    id: row.id,
    title: title || row.category || 'Maintenance request',
    detail: detail || row.details || '',
    category: row.category,
    updatedAt: toISODate(new Date(row.updated_at)),
    status: statusFromDb(row.status),
    photoUri: photoUrl(Array.isArray(row.photo_paths) ? row.photo_paths[0] : undefined),
  };
}

async function loadTickets(renterId: string): Promise<MaintenanceTicket[]> {
  const { data, error } = await supabase
    .from('maintenance_tickets')
    .select('*')
    .eq('renter_id', renterId)
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message || 'Could not load your maintenance reports.');
  return ((data ?? []) as DbMaintenanceRow[]).map(mapRow);
}

/** Shared hook state so the screen and the dashboard stay in sync. */
export function useMaintenanceState(): {
  tickets: MaintenanceTicket[];
  loading: boolean;
  error: string | null;
  reload: () => void;
} {
  const { session } = useAuthSession();
  const renterId = session?.user.id ?? null;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    ownerId: string | null;
    revision: number;
    tickets: MaintenanceTicket[];
    error: string | null;
  }>({ ownerId: null, revision: -1, tickets: [], error: null });

  const reload = useCallback(() => setRevision((value) => value + 1), []);
  useFocusEffect(useCallback(() => {
    reload();
    const timer = setInterval(reload, 60000);
    return () => clearInterval(timer);
  }, [reload]));

  useEffect(() => {
    let active = true;
    if (!renterId) {
      return () => {
        active = false;
      };
    }
    void loadTickets(renterId)
      .then((rows) => {
        if (!active) return;
        setResult({ ownerId: renterId, revision, tickets: rows, error: null });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setResult({
          ownerId: renterId,
          revision,
          tickets: [],
          error:
            cause instanceof Error
              ? cause.message
              : 'Could not load your maintenance reports.',
        });
      });
    return () => {
      active = false;
    };
  }, [renterId, revision]);

  const fresh = result.ownerId === renterId && result.revision === revision;

  return {
    tickets: renterId && result.ownerId === renterId ? result.tickets : [],
    loading: renterId ? !fresh : false,
    error: renterId && fresh ? result.error : null,
    reload,
  };
}

export function useMaintenanceTickets(): MaintenanceTicket[] {
  return useMaintenanceState().tickets;
}

/* ------------------------------------------------------- landlord tickets */

export type LandlordMaintenanceStatus =
  | 'submitted'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'rejected';

export interface LandlordMaintenanceTicket {
  id: string;
  propertyId: string;
  roomId: string | null;
  tenancyId: string | null;
  renterId: string | null;
  category: string;
  details: string;
  photoUri?: string;
  status: LandlordMaintenanceStatus;
  createdAt: string;
  updatedAt: string;
}

const LANDLORD_STATUSES: readonly LandlordMaintenanceStatus[] = [
  'submitted',
  'scheduled',
  'in_progress',
  'completed',
  'rejected',
];

function landlordStatusFromDb(status: string): LandlordMaintenanceStatus {
  if (!LANDLORD_STATUSES.includes(status as LandlordMaintenanceStatus)) throw new Error(`Unknown maintenance status: ${status}`);
  return status as LandlordMaintenanceStatus;
}

function mapLandlordRow(row: DbMaintenanceRow): LandlordMaintenanceTicket {
  return {
    id: row.id,
    propertyId: row.property_id,
    roomId: row.room_id,
    tenancyId: row.tenancy_id,
    renterId: row.renter_id,
    category: row.category,
    details: row.details ?? '',
    photoUri: photoUrl(Array.isArray(row.photo_paths) ? row.photo_paths[0] : undefined),
    status: landlordStatusFromDb(row.status),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function loadLandlordTickets(owner: string): Promise<LandlordMaintenanceTicket[]> {
  const properties = await supabase.from('properties').select('id').eq('landlord_id', owner);
  if (properties.error) throw new Error(properties.error.message);
  if (!properties.data.length) return [];
  const { data, error } = await supabase
    .from('maintenance_tickets')
    .select('*')
    .in('property_id',properties.data.map(p => p.id))
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message || 'Could not load maintenance tickets.');
  return ((data ?? []) as DbMaintenanceRow[]).map(mapLandlordRow);
}

/**
 * Authorized renter-submitted maintenance tickets visible to the signed-in
 * landlord. RLS scopes rows to properties the landlord owns.
 */
export function useLandlordMaintenanceState(): {
  tickets: LandlordMaintenanceTicket[];
  loading: boolean;
  error: string | null;
  reload: () => void;
} {
  const { session } = useAuthSession();
  const userId = session?.user.id ?? null;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    ownerId: string | null;
    revision: number;
    tickets: LandlordMaintenanceTicket[];
    error: string | null;
  }>({ ownerId: null, revision: -1, tickets: [], error: null });

  const reload = useCallback(() => setRevision((value) => value + 1), []);
  useFocusEffect(useCallback(() => {
    reload();
    const timer = setInterval(reload, 60000);
    return () => clearInterval(timer);
  }, [reload]));

  useEffect(() => {
    let active = true;
    if (!userId) return () => { active = false; };
    void loadLandlordTickets(userId)
      .then((rows) => {
        if (!active) return;
        setResult({ ownerId: userId, revision, tickets: rows, error: null });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setResult({
          ownerId: userId,
          revision,
          tickets: [],
          error: cause instanceof Error ? cause.message : 'Could not load maintenance tickets.',
        });
      });
    return () => { active = false; };
  }, [userId, revision]);

  const fresh = result.ownerId === userId && result.revision === revision;

  return {
    tickets: userId && result.ownerId === userId ? result.tickets : [],
    loading: userId ? !fresh : false,
    error: userId && fresh ? result.error : null,
    reload,
  };
}

export async function updateMaintenanceTicketStatus(
  id: string,
  status: LandlordMaintenanceStatus,
): Promise<void> {
  const { error } = await supabase
    .from('maintenance_tickets')
    .update({
      status,
      resolved_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', id).select('id').single();
  if (error) throw new Error(error.message || 'Could not update the maintenance ticket.');
}

function decodeBase64(value: string): ArrayBuffer {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw new Error('The selected photo data is invalid.');
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const padding = value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0;
  const output = new Uint8Array(Math.floor((value.length * 3) / 4) - padding);
  let accumulator = 0;
  let bits = 0;
  let offset = 0;
  for (const character of value) {
    if (character === '=') break;
    const digit = alphabet.indexOf(character);
    if (digit < 0) throw new Error('The selected photo data is invalid.');
    accumulator = (accumulator << 6) | digit;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output[offset++] = (accumulator >> bits) & 0xff;
    }
  }
  return output.buffer;
}

function normalizeMimeType(photo: MaintenancePhoto): string {
  const declared = (photo.mimeType ?? '').trim().toLowerCase();
  if (declared) return declared === 'image/jpg' ? 'image/jpeg' : declared;
  const name = (photo.fileName ?? '').toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function fileExtension(mimeType: string): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
}

async function uploadPhoto(renterId: string, photo: MaintenancePhoto): Promise<string> {
  const mimeType = normalizeMimeType(photo);
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error('Photos must be JPEG, PNG, or WebP images.');
  }
  const bytes = decodeBase64(photo.base64);
  if (bytes.byteLength === 0) throw new Error('That photo is empty. Choose a different image.');
  if (bytes.byteLength > MAX_MAINTENANCE_PHOTO_BYTES) {
    throw new Error('Photos must be 8 MB or smaller.');
  }
  const path = `${renterId}/${Crypto.randomUUID()}.${fileExtension(mimeType)}`;
  const { error } = await supabase.storage
    .from(MAINTENANCE_MEDIA_BUCKET)
    .upload(path, bytes, { contentType: mimeType, cacheControl: '3600', upsert: false });
  if (error) throw new Error(`Could not upload the photo: ${error.message}`);
  return path;
}

async function activeTenancyFor(renterId: string): Promise<ActiveTenancyRef> {
  const { data, error } = await supabase
    .from('tenancies')
    .select('id, property_id, room_id')
    .eq('renter_id', renterId)
    .eq('status', 'active')
    .lte('lease_start', manilaDate())
    .or(`lease_end.is.null,lease_end.gte.${manilaDate()}`)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<ActiveTenancyRef>();
  if (error) throw new Error(error.message || 'Could not load your tenancy.');
  if (!data) {
    throw new Error('You need an active tenancy before you can report a maintenance issue.');
  }
  return data;
}

export async function submitMaintenanceTicket(
  input: MaintenanceInput,
): Promise<MaintenanceTicket> {
  const { data: { session } } = await supabase.auth.getSession();
  const renterId = session?.user.id;
  if (!renterId) throw new Error('Sign in before reporting a maintenance issue.');

  const title = input.title.trim();
  const detail = input.detail.trim();
  if (!title || !detail) throw new Error('Please add a title and a short description.');

  const tenancy = await activeTenancyFor(renterId);
  const photoPath = input.photo ? await uploadPhoto(renterId, input.photo) : null;
  const details = `${title}\n${detail}`;

  const { data, error } = await supabase
    .from('maintenance_tickets')
    .insert({
      property_id: tenancy.property_id,
      room_id: tenancy.room_id,
      tenancy_id: tenancy.id,
      renter_id: renterId,
      category: input.category,
      details,
      photo_paths: photoPath ? [photoPath] : [],
      status: 'submitted',
    })
    .select('*')
    .single<DbMaintenanceRow>();

  if (error) {
    if (photoPath) {
      await supabase.storage.from(MAINTENANCE_MEDIA_BUCKET).remove([photoPath]);
    }
    throw new Error(error.message || 'Could not submit your maintenance report.');
  }

  return mapRow(data);
}
