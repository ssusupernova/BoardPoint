import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/backend/config/supabase';
import type { RenterListing, RoomCategory } from '@/data/renter';
import type { GeoPoint } from '@/services/geocode';
import { useAuthSession } from '@/services/auth';
import {
  createDefaultForm,
  loadChecklist,
  toChecklist,
  type RenterChecklist,
} from '@/services/checklist';
import { listingPhotoPublicUrl } from '@/services/propertyMedia';
import { distanceBetweenKm } from '@/utils/distance';
import { barangayName, CITY, moderationAllowsDiscovery } from './listingRules';
import { isWithinDapitanBoundary } from './dapitanGeography';
import { parseCount, parseMoney } from '@/utils/numeric';

/**
 * Renter listing discovery.
 *
 * Reads published properties and their available rooms from the authoritative
 * relational tables. The hosted schema stores listing photos as `photo_paths`,
 * rent as `monthly_rent`, capacity as `max_capacity` and availability as
 * `availability`.
 */

export const ROOM_CATEGORY_ORDER: RoomCategory[] = [
  'Village House',
  'Condo',
  'Apartment',
  'Boarding House',
];

interface DbPropertyRow {
  id: string;
  landlord_id: string;
  name: string | null;
  description: string | null;
  address: string | null;
  region: string | null;
  map_location_set: boolean | null;
  city: string | null;
  barangay: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  photo_paths?: string[] | null;
  cover_photo_path?: string | null;
  photos?: string[] | null;
  amenities?: string[] | null;
  house_rules?: string | string[] | null;
  listing_status: string | null;
  moderation_status?: string | null;
  rooms: DbRoomRow[] | null;
}

interface DbRoomRow {
  id: string;
  property_id: string;
  label: string | null;
  description: string | null;
  room_type: string | null;
  privacy?: string | null;
  monthly_rent?: number | string | null;
  max_capacity?: number | string | null;
  availability?: string | null;
  furnishings?: string[] | null;
  photo_paths?: string[] | null;
  photos?: string[] | null;
}

export interface ListingDistanceOrigin {
  point: GeoPoint;
  label: string;
}

function numberValue(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function roomPhotos(room: DbRoomRow): string[] {
  const source = room.photo_paths ?? room.photos ?? [];
  if (!Array.isArray(source)) return [];
  return source
    .map((photo) => listingPhotoPublicUrl(photo))
    .filter((photo): photo is string => Boolean(photo));
}

function propertyPhotos(property: DbPropertyRow): string[] {
  const source = property.photo_paths ?? property.photos ?? [];
  const paths = Array.isArray(source) ? source : [];
  const cover = property.cover_photo_path ? [property.cover_photo_path] : [];
  return [...new Set([...cover, ...paths])]
    .map((photo) => listingPhotoPublicUrl(photo))
    .filter((photo): photo is string => Boolean(photo));
}

function isRoomAvailable(room: DbRoomRow, eligible: Set<string> | null): boolean {
  return (eligible ? eligible.has(room.id) : room.availability === 'available') && parseCount(String(room.max_capacity)) > 0 &&
    parseMoney(String(room.monthly_rent)) > 0;
}

function isPropertyVisible(property: DbPropertyRow): boolean {
  if ((property.listing_status ?? '').toLowerCase() !== 'published') {
    return false;
  }
  const moderation = (property.moderation_status ?? '').trim().toLowerCase();
  return Boolean(property.landlord_id) && moderationAllowsDiscovery(moderation) &&
    property.city?.trim().toLowerCase() === CITY.toLowerCase() &&
    !!barangayName(property.barangay ?? '') && property.map_location_set === true &&
    isWithinDapitanBoundary({ latitude: Number(property.latitude), longitude: Number(property.longitude) });
}

function roomTypeLabel(room: DbRoomRow): RenterListing['roomType'] {
  return room.room_type === 'private_room' ? 'Private room' : 'Shared room';
}

function privacyLabel(room: DbRoomRow): RenterListing['privacy'] {
  if (room.room_type === 'private_room') return 'Private';
  if (room.privacy === 'private') return 'Private';
  if (room.privacy === 'shared') return 'Shared';
  return room.room_type === 'private_room' ? 'Private' : 'Shared';
}

function occupancyLabel(room: DbRoomRow): string | undefined {
  const capacity = Number(room.max_capacity);
  if (capacity <= 0) return undefined;
  return capacity === 1 ? '1 person' : `${capacity} persons`;
}

function houseRuleLabels(property: DbPropertyRow): string[] {
  const rules = property.house_rules;
  if (Array.isArray(rules)) return rules.filter(Boolean);
  if (typeof rules === 'string' && rules.trim()) {
    return rules
      .split(/[\n,]/)
      .map((rule) => rule.trim())
      .filter(Boolean);
  }
  return [];
}

function amenityLabels(property: DbPropertyRow, room: DbRoomRow): string[] {
  const amenities = Array.isArray(property.amenities) ? property.amenities : [];
  const furnishings = Array.isArray(room.furnishings) ? room.furnishings : [];
  return [...new Set([...amenities, ...furnishings, ...houseRuleLabels(property)])];
}

function featureBadges(labels: string[]): string[] {
  const known = ['Wi-Fi', 'Private bathroom', 'Air conditioning', 'Kitchen access'];
  const matched = known.filter((label) =>
    labels.some((value) => value.toLowerCase().includes(label.toLowerCase()))
  );
  if (matched.length > 0) return matched.slice(0, 3);
  return labels.slice(0, 3);
}

function areaLabel(property: DbPropertyRow): string {
  const parts = [property.barangay, property.city, property.region]
    .map((part) => (part ?? '').trim())
    .filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  return (property.address ?? '').trim();
}

function categoryFor(property: DbPropertyRow, room: DbRoomRow): RoomCategory {
  const haystack = `${property.name ?? ''} ${property.description ?? ''} ${room.label ?? ''}`
    .toLowerCase();
  if (haystack.includes('condo') || haystack.includes('condominium') || haystack.includes('tower')) {
    return 'Condo';
  }
  if (haystack.includes('apartment') || haystack.includes('apartments')) {
    return 'Apartment';
  }
  if (haystack.includes('village') || haystack.includes('house') || haystack.includes('homes')) {
    return 'Village House';
  }
  return 'Boarding House';
}

function coordinate(value: unknown): number | null {
  if (value == null) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function mapListing(
  property: DbPropertyRow,
  room: DbRoomRow,
  origin?: ListingDistanceOrigin | null,
): RenterListing {
  const latitude = coordinate(property.latitude);
  const longitude = coordinate(property.longitude);
  const distanceKnown = Boolean(
    origin && latitude !== null && longitude !== null,
  );
  const distanceKm =
    distanceKnown && origin
      ? distanceBetweenKm(origin.point, { latitude: latitude as number, longitude: longitude as number })
      : 0;
  const propertyImages = propertyPhotos(property);
  const roomImages = roomPhotos(room);
  const galleryUris = [...new Set([...roomImages, ...propertyImages])];
  const imageUri = galleryUris[0];
  const labels = amenityLabels(property, room);
  const rules = houseRuleLabels(property);
  const barangay = (property.barangay ?? '').trim();
  const city = (property.city ?? '').trim();
  const barangayLabel = [barangay, city].filter(Boolean).join(', ') || areaLabel(property);
  const description = (room.description ?? '').trim() || (property.description ?? '').trim() || undefined;
  const contactName =
    typeof (property as DbPropertyRow & { contact_name?: unknown }).contact_name === 'string'
      ? ((property as DbPropertyRow & { contact_name?: string }).contact_name ?? '').trim()
      : '';

  return {
    id: room.id,
    title: `${(property.name ?? 'Property').trim()} • ${(room.label ?? 'Room').trim()}`,
    propertyName: (property.name ?? '').trim(),
    area: areaLabel(property),
    addressLine: (property.address ?? '').trim() || areaLabel(property),
    barangayLabel,
    description,
    houseRules: rules,
    latitude,
    longitude,
    landlordName: contactName || undefined,
    roomType: roomTypeLabel(room),
    price: numberValue(room.monthly_rent),
    maxCapacity: Number(room.max_capacity),
    distanceKm,
    distanceKnown,
    distanceFromLabel: distanceKnown ? origin?.label : undefined,
    matchPercent: 0,
    roomLabel: (room.label ?? '').trim() || undefined,
    privacy: privacyLabel(room),
    occupancy: occupancyLabel(room),
    featureBadges: featureBadges(labels),
    amenities: labels,
    availabilityLabel: 'Available now',
    imageUri,
    galleryUris,
    photoUris: galleryUris,
    propertyPhotoUris: propertyImages,
    category: categoryFor(property, room),
    landlordId: property.landlord_id,
    propertyId: property.id,
    landlordRoomId: room.id,
    available: true,
  };
}

/** Intersect the RLS-scoped catalog with date-dependent availability. Older
 * installations only have the manual availability gate until SQL approval. */
async function availableRooms(): Promise<Set<string> | null> {
  const { data, error } = await supabase.rpc('boardpoint_available_rooms');
  if (error?.code === 'PGRST202') return null;
  if (error) throw new Error(`Could not check room availability: ${error.message}`);
  return new Set(data.map((row: { room_id: string }) => row.room_id));
}

export async function fetchPublishedListings(
  origin?: ListingDistanceOrigin | null,
): Promise<RenterListing[]> {
  const { data, error } = await supabase
    .from('properties')
    .select('*, rooms(*)')
    .eq('listing_status', 'published')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Could not load rooms right now.');
  }

  const eligible = await availableRooms();
  const listings: RenterListing[] = [];
  for (const property of (data ?? []) as DbPropertyRow[]) {
    if (!isPropertyVisible(property)) continue;
    const rooms = Array.isArray(property.rooms) ? property.rooms : [];
    for (const room of rooms) {
      if (!isRoomAvailable(room, eligible)) continue;
      listings.push(mapListing(property, room, origin));
    }
  }
  return listings;
}

export async function fetchRoomListing(
  roomId: string,
  origin?: ListingDistanceOrigin | null,
): Promise<RenterListing | null> {
  const { data: room, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('id', roomId)
    .maybeSingle<DbRoomRow>();

  if (error) {
    throw new Error(error.message || 'Could not load that room.');
  }
  if (!room) return null;

  const { data: property, error: propertyError } = await supabase
    .from('properties')
    .select('*')
    .eq('id', room.property_id)
    .eq('listing_status', 'published')
    .maybeSingle<DbPropertyRow>();

  if (propertyError) {
    throw new Error(propertyError.message || 'Could not load that property.');
  }
  if (!property || !isPropertyVisible(property)) return null;
  const eligible = await availableRooms();
  if (!isRoomAvailable(room, eligible)) return null;

  return mapListing(property, room, origin);
}

export function isListingAvailable(listing: RenterListing): boolean {
  return listing.available;
}

/** Free-text discovery does not apply recommendation cutoffs. */
export function matchesListing(listing: RenterListing, search: string): boolean {
  const query = search.trim().toLowerCase();
  return !query || [listing.title, listing.propertyName, listing.roomLabel, listing.addressLine,
    listing.area, listing.barangayLabel, listing.roomType].some(field => field?.toLowerCase().includes(query));
}

export interface RenterListingsState {
  listings: RenterListing[];
  /** Effective checklist (saved preferences, or sensible defaults). */
  checklist: RenterChecklist | null;
  /** False when the renter has not saved preferences yet. */
  hasSavedPreferences: boolean;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Loads published, available rooms together with the renter's checklist so
 * every discovery surface shares one fetch, origin, and error state.
 */
export function useRenterListingsState(): RenterListingsState {
  const { session } = useAuthSession();
  const renterId = session?.user.id ?? null;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    ownerId: string | null;
    revision: number;
    listings: RenterListing[];
    checklist: RenterChecklist | null;
    hasSavedPreferences: boolean;
    error: string | null;
  }>({
    ownerId: null,
    revision: -1,
    listings: [],
    checklist: null,
    hasSavedPreferences: false,
    error: null,
  });

  const reload = useCallback(() => setRevision((value) => value + 1), []);
  const hasFocusedOnceRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!hasFocusedOnceRef.current) {
        hasFocusedOnceRef.current = true;
        return;
      }
      reload();
    }, [reload]),
  );

  useEffect(() => {
    let active = true;
    if (!renterId) {
      return () => {
        active = false;
      };
    }

    void (async () => {
      let saved: RenterChecklist | null = null;
      try {
        saved = await loadChecklist(renterId);
      } catch {
        saved = null;
      }
      if (!active) return;
      const effective = saved ?? toChecklist(createDefaultForm());

      const origin: ListingDistanceOrigin | null = effective.originPoint
        ? { point: effective.originPoint, label: effective.originLabel || 'your area' }
        : null;

      try {
        const rows = await fetchPublishedListings(origin);
        if (!active) return;
        setResult({
          ownerId: renterId,
          revision,
          listings: rows,
          checklist: effective,
          hasSavedPreferences: saved !== null,
          error: null,
        });
      } catch (cause: unknown) {
        if (!active) return;
        setResult({
          ownerId: renterId,
          revision,
          listings: [],
          checklist: effective,
          hasSavedPreferences: saved !== null,
          error: cause instanceof Error ? cause.message : 'Could not load rooms right now.',
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [renterId, revision]);

  const fresh = result.ownerId === renterId && result.revision === revision;

  return {
    listings: renterId && result.ownerId === renterId ? result.listings : [],
    checklist: renterId && result.ownerId === renterId ? result.checklist : null,
    hasSavedPreferences: renterId && result.ownerId === renterId ? result.hasSavedPreferences : false,
    loading: renterId ? !fresh : false,
    error: renterId && fresh ? result.error : null,
    reload,
  };
}
