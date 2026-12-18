import * as Crypto from 'expo-crypto';
import { supabase } from '@/backend/config/supabase';
import { DEFAULT_MAP_POINT } from '@/services/geocode';
import { assertPublishable, barangayName, CITY, fullAddress, moderationAllowsDiscovery, publishValidationErrors, REGION } from './listingRules';
import { isWithinDapitanBoundary } from './dapitanGeography';
import { databaseNumber, parseCount, parseMoney } from '@/utils/numeric';
import { formatPhPhoneForDisplay, isValidPhPhone, PH_PHONE_ERROR } from '@/utils/phone';
import {
  deleteListingPhotos,
  prepareListingPhotos,
  type ListingPhotoContext,
} from '@/services/propertyMedia';
import type {
  LandlordProperty,
  LandlordRoom,
  ListingStatus,
  PropertyFormInput,
  RoomAvailability,
  RoomFormInput,
  RoomType,
} from '@/services/landlordData';

/**
 * Relational property/room service.
 *
 * The hosted schema (which is authoritative) stores listing rows in
 * `public.properties`/`public.rooms` and uses these vocabularies:
 *   - property listing status: draft | published | inactive | archived
 *   - room type: private_room | shared_room | bed_space
 *   - room availability: available | occupied | reserved | maintenance
 *
 * The UI keeps the friendlier display labels from `landlordData`; translation
 * happens here so screens never need to know the database vocabulary.
 */

type DbListingStatus = 'draft' | 'published' | 'inactive' | 'archived';
type DbRoomType = 'private_room' | 'shared_room' | 'bed_space';
type DbRoomAvailability = 'available' | 'occupied' | 'reserved' | 'maintenance';
type DbRoomPrivacy = 'private' | 'shared';

interface PropertyRow {
  id: string;
  landlord_id: string;
  name: string | null;
  description: string | null;
  address: string | null;
  region: string | null;
  city: string | null;
  barangay: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  map_location_set: boolean | null;
  photo_paths: string[] | null;
  cover_photo_path: string | null;
  amenities: string[] | null;
  house_rules: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  listing_status: string | null;
  moderation_status: string | null;
  created_at: string | null;
  updated_at: string | null;
  rooms: RoomRow[] | null;
}

interface RoomRow {
  id: string;
  property_id: string;
  label: string | null;
  description: string | null;
  room_type: string | null;
  privacy: string | null;
  monthly_rent: number | string | null;
  max_capacity: number | string | null;
  availability: string | null;
  furnishings: string[] | null;
  photo_paths: string[] | null;
  created_at: string | null;
  updated_at: string | null;
}

interface NormalizedRoomInput {
  label: string;
  rent: number;
  availability: DbRoomAvailability;
  roomType: DbRoomType;
  privacy: DbRoomPrivacy;
  maxCapacity: number;
  description: string;
  furnishings: string[];
}

const LISTING_STATUS_TO_DB: Record<ListingStatus, DbListingStatus> = {
  Draft: 'draft',
  Published: 'published',
  Inactive: 'inactive',
  Archived: 'archived',
};

const LISTING_STATUS_FROM_DB: Record<string, ListingStatus> = {
  draft: 'Draft',
  published: 'Published',
  inactive: 'Inactive',
  archived: 'Archived',
};

const ROOM_TYPE_TO_DB: Record<RoomType, DbRoomType> = {
  'Private Room': 'private_room',
  'Shared Room': 'shared_room',
  'Bed Space': 'bed_space',
};

const ROOM_TYPE_FROM_DB: Record<string, RoomType> = {
  private_room: 'Private Room',
  shared_room: 'Shared Room',
  bed_space: 'Bed Space',
};

const AVAILABILITY_TO_DB: Record<RoomAvailability, DbRoomAvailability> = {
  Available: 'available',
  Occupied: 'occupied',
  Reserved: 'reserved',
  Maintenance: 'maintenance',
};

const AVAILABILITY_FROM_DB: Record<string, RoomAvailability> = {
  available: 'Available',
  occupied: 'Occupied',
  reserved: 'Reserved',
  maintenance: 'Maintenance',
};

const ALLOWED_TRANSITIONS: Record<ListingStatus, ListingStatus[]> = {
  Draft: ['Draft', 'Published', 'Archived'],
  Published: ['Published', 'Inactive', 'Archived'],
  Inactive: ['Inactive', 'Published', 'Archived'],
  Archived: ['Archived', 'Draft'],
};

const PROPERTY_SELECT = '*, rooms(*)';

function isDbRoomType(value: string | null | undefined): value is DbRoomType {
  return value === 'private_room' || value === 'shared_room' || value === 'bed_space';
}

function isDbRoomAvailability(
  value: string | null | undefined,
): value is DbRoomAvailability {
  return (
    value === 'available'
    || value === 'occupied'
    || value === 'reserved'
    || value === 'maintenance'
  );
}

function serviceError(error: unknown, fallback: string): Error {
  if (error instanceof Error) return error;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String((error as { message: unknown }).message);
    if (message) return new Error(message);
  }
  return new Error(fallback);
}

function trimmed(value: string | null | undefined): string {
  return (value ?? '').trim();
}

function coordinate(value: unknown, fallback: number): number {
  if (value == null) return fallback;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function photosFromRow(
  photoPaths: string[] | null | undefined,
  coverPhotoPath?: string | null,
): string[] {
  const paths = Array.isArray(photoPaths)
    ? photoPaths.filter((path): path is string => typeof path === 'string' && Boolean(path))
    : [];
  if (coverPhotoPath && !paths.includes(coverPhotoPath)) paths.unshift(coverPhotoPath);
  return [...new Set(paths)];
}

function listingStatusFromDb(value: string | null | undefined): ListingStatus {
  return LISTING_STATUS_FROM_DB[value ?? ''] ?? 'Draft';
}

function roomTypeFromDb(value: string | null | undefined): RoomType {
  return ROOM_TYPE_FROM_DB[value ?? ''] ?? 'Private Room';
}

function roomAvailabilityFromDb(
  value: string | null | undefined,
): RoomAvailability {
  return AVAILABILITY_FROM_DB[value ?? ''] ?? 'Maintenance';
}

function privacyForRoomType(roomType: DbRoomType): DbRoomPrivacy {
  return roomType === 'private_room' ? 'private' : 'shared';
}

function isPrivatePrivacy(value: string): boolean {
  return value === 'private' || value === 'semi_private' || value === 'semi-private';
}

function normalizePrivacy(
  roomType: DbRoomType,
  value: string | null | undefined,
): DbRoomPrivacy {
  // The UI derives privacy from the room type. Accept an explicit private
  // variant for private rooms, but always send the canonical database value.
  const candidate = (value ?? '').trim().toLowerCase();
  if (roomType === 'private_room' && isPrivatePrivacy(candidate)) return 'private';
  return privacyForRoomType(roomType);
}

function privacyLabel(value: string | null | undefined): 'Private' | 'Shared' {
  return isPrivatePrivacy((value ?? '').toLowerCase()) ? 'Private' : 'Shared';
}

export function roomFromRow(row: RoomRow): LandlordRoom {
  const capacity = parseCount(String(row.max_capacity));
  if (!capacity) throw new Error(`Missing maximum occupants for room ${row.label ?? row.id}.`);
  const roomType = roomTypeFromDb(row.room_type);
  const availability = roomAvailabilityFromDb(row.availability);
  return {
    id: row.id,
    label: trimmed(row.label),
    rent: databaseNumber(row.monthly_rent),
    status: availability === 'Occupied' ? 'Occupied' : 'Available',
    availability,
    roomType,
    maxCapacity: capacity,
    description: row.description ?? '',
    furnishings: Array.isArray(row.furnishings) ? row.furnishings : [],
    photos: photosFromRow(row.photo_paths),
    privacy: privacyLabel(row.privacy),
  };
}

export function propertyFromRow(row: PropertyRow): LandlordProperty {
  const photos = photosFromRow(row.photo_paths, row.cover_photo_path);
  const rooms = Array.isArray(row.rooms) ? row.rooms.map(roomFromRow) : [];
  rooms.sort((left, right) =>
    left.label.localeCompare(right.label, undefined, { numeric: true })
  );

  return {
    id: row.id,
    landlordId: row.landlord_id,
    createdAt: row.created_at,
    name: row.name ?? '',
    description: row.description ?? '',
    address: row.address ?? '',
    region: row.region ?? '',
    city: row.city ?? '',
    barangay: row.barangay ?? '',
    latitude: coordinate(row.latitude, DEFAULT_MAP_POINT.latitude),
    longitude: coordinate(row.longitude, DEFAULT_MAP_POINT.longitude),
    mapLocationSet: Boolean(row.map_location_set && row.latitude != null && row.longitude != null &&
      isWithinDapitanBoundary({ latitude: Number(row.latitude), longitude: Number(row.longitude) })),
    photos,
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    houseRules: row.house_rules ?? '',
    contactName: row.contact_name ?? '',
    contactPhone: row.contact_phone ?? '',
    contactEmail: row.contact_email ?? '',
    listingStatus: listingStatusFromDb(row.listing_status),
    moderationStatus: row.moderation_status,
    imageUri: photos[0],
    rooms,
  };
}

function validateLocationAndPhone(input: PropertyFormInput) {
  if (!isWithinDapitanBoundary(input)) throw new Error('Place the pin inside Dapitan City.');
  if (input.barangay && !barangayName(input.barangay)) throw new Error('Choose a Dapitan City barangay.');
  if (input.contactPhone && !isValidPhPhone(formatPhPhoneForDisplay(input.contactPhone))) throw new Error(PH_PHONE_ERROR);
}

function assertTransition(from: ListingStatus, to: ListingStatus): void {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new Error(
      `A listing that is ${from.toLowerCase()} cannot be moved to ${to.toLowerCase()}.`,
    );
  }
}

async function getPropertyRow(
  landlordId: string,
  propertyId: string,
): Promise<PropertyRow> {
  const { data, error } = await supabase
    .from('properties')
    .select(PROPERTY_SELECT)
    .eq('id', propertyId)
    .eq('landlord_id', landlordId)
    .maybeSingle<PropertyRow>();
  if (error) {
    throw serviceError(error, 'Could not load the property.');
  }
  if (!data) {
    throw new Error('That property could not be found or you do not have access to it.');
  }
  return data;
}

async function assertPropertyOwned(
  landlordId: string,
  propertyId: string,
): Promise<void> {
  const { data, error } = await supabase
    .from('properties')
    .select('id, landlord_id')
    .eq('id', propertyId)
    .eq('landlord_id', landlordId)
    .maybeSingle<{ id: string; landlord_id: string }>();
  if (error) {
    throw serviceError(error, 'Could not verify the property owner.');
  }
  if (!data) {
    throw new Error('That property could not be found or you do not have access to it.');
  }
}

async function getRoomRow(
  propertyId: string,
  roomId: string,
): Promise<RoomRow> {
  const { data, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('id', roomId)
    .eq('property_id', propertyId)
    .maybeSingle<RoomRow>();
  if (error) {
    throw serviceError(error, 'Could not load the room.');
  }
  if (!data) throw new Error('That room could not be found.');
  return data;
}

async function assertUniqueRoomLabel(
  propertyId: string,
  label: string,
  roomId: string | null,
): Promise<void> {
  const { data, error } = await supabase
    .from('rooms')
    .select('id, label')
    .eq('property_id', propertyId);
  if (error) {
    throw serviceError(error, 'Could not check the room name.');
  }
  const wanted = label.trim().toLowerCase();
  const clash = (data ?? []).find(
    (row) =>
      row.id !== roomId
      && (row.label ?? '').trim().toLowerCase() === wanted,
  );
  if (clash) {
    throw new Error(`A room named "${label.trim()}" already exists in this property.`);
  }
}

function normalizeRoomInput(
  input: Partial<RoomFormInput>,
  existing: RoomRow | null,
): NormalizedRoomInput {
  const label = trimmed(input.label ?? existing?.label);
  if (!label) throw new Error('Room name is required.');

  const rent = parseMoney(String(input.rent ?? existing?.monthly_rent));
  if (!(rent > 0)) throw new Error('Enter a positive monthly rent with at most two decimal places.');

  const roomType: DbRoomType = input.roomType
    ? ROOM_TYPE_TO_DB[input.roomType]
    : isDbRoomType(existing?.room_type)
      ? existing.room_type
      : 'private_room';

  const availability: DbRoomAvailability = input.availability
    ? AVAILABILITY_TO_DB[input.availability]
    : input.status
      ? input.status === 'Occupied'
        ? 'occupied'
        : 'available'
      : isDbRoomAvailability(existing?.availability)
        ? existing.availability
        : 'available';

  const maxCapacity = parseCount(String(input.maxCapacity ?? existing?.max_capacity));
  if (!Number.isInteger(maxCapacity) || maxCapacity < 1) {
    throw new Error('Maximum capacity must be a whole number of at least 1.');
  }

  return {
    label,
    rent,
    availability,
    roomType,
    privacy: normalizePrivacy(roomType, existing?.privacy),
    maxCapacity,
    description:
      input.description !== undefined
        ? input.description.trim()
        : existing?.description ?? '',
    furnishings: input.furnishings ?? existing?.furnishings ?? [],
  };
}

function roomPhotoContext(
  landlordId: string,
  propertyId: string,
  roomId: string,
): ListingPhotoContext {
  return { landlordId, propertyId, roomId };
}

function propertyPayload(
  input: PropertyFormInput,
  listingStatus: ListingStatus,
  photos: string[],
): Record<string, unknown> {
  return {
    name: input.name.trim(),
    description: input.description.trim(),
    address: fullAddress(input.address),
    region: REGION,
    city: CITY,
    barangay: barangayName(input.barangay) ?? '',
    latitude: input.latitude,
    longitude: input.longitude,
    map_location_set: input.mapLocationSet,
    photo_paths: photos,
    cover_photo_path: photos[0] ?? null,
    amenities: input.amenities ?? [],
    house_rules: input.houseRules ?? '',
    contact_name: input.contactName.trim(),
    contact_phone: input.contactPhone.trim(),
    contact_email: input.contactEmail.trim(),
    listing_status: LISTING_STATUS_TO_DB[listingStatus],
  };
}

export async function listLandlordProperties(
  landlordId: string,
): Promise<LandlordProperty[]> {
  const { data, error } = await supabase
    .from('properties')
    .select(PROPERTY_SELECT)
    .eq('landlord_id', landlordId)
    .order('created_at', { ascending: false });
  if (error) {
    throw serviceError(error, 'Could not load your properties.');
  }
  return ((data ?? []) as PropertyRow[]).map(propertyFromRow);
}

export async function createPropertyRecord(
  landlordId: string,
  input: PropertyFormInput,
  listingStatus: ListingStatus = 'Draft',
  initialRooms: RoomFormInput[] = [],
  propertyId: string = Crypto.randomUUID(),
  onSavedPhotos?: (photos: string[]) => void,
): Promise<LandlordProperty> {
  validateLocationAndPhone(input);
  if (listingStatus === 'Published') assertPublishable({ ...input, rooms: initialRooms });
  const labels = initialRooms.map(room => normalizeRoomInput(room, null).label.toLowerCase());
  if (new Set(labels).size !== labels.length) throw new Error('Room names must be unique within this property.');
  // The form retains the same UUID across retries, including a lost insert response.
  const { data: prior, error: lookupError } = await supabase.from('properties').select(PROPERTY_SELECT)
    .eq('landlord_id', landlordId).eq('id', propertyId).maybeSingle<PropertyRow>();
  if (lookupError) throw serviceError(lookupError, 'Could not check the draft.');
  if (prior && prior.listing_status !== 'draft') {
    if (prior.listing_status === 'published' && listingStatus === 'Published') return propertyFromRow(prior);
    throw new Error('The saved listing changed. Open it from Properties to continue.');
  }
  const photos = await prepareListingPhotos(input.photos, { landlordId, propertyId });
  onSavedPhotos?.(photos);
  const payload = propertyPayload(input, 'Draft', photos);
  const table = supabase.from('properties');
  const write = prior ? table.update(payload).eq('landlord_id', landlordId).eq('id', propertyId).eq('listing_status','draft')
    : table.insert({ ...payload, id: propertyId, landlord_id: landlordId });
  const { data: saved, error } = await write.select(PROPERTY_SELECT).single<PropertyRow>();
  if (error || !saved || saved.id !== propertyId) throw serviceError(error, 'Draft was not saved. Retry.');
  for (const room of initialRooms) {
    if (room.id && saved.rooms?.some(item => item.id === room.id)) {
      await updateRoomRecord(landlordId, saved.id, room.id, room);
    } else {
      await createRoomRecord(landlordId, saved.id, room);
    }
  }
  return listingStatus === 'Published' ? setListingStatusRecord(landlordId, saved.id, listingStatus)
    : propertyFromRow(await getPropertyRow(landlordId, saved.id));
}

export async function updatePropertyRecord(
  landlordId: string,
  propertyId: string,
  patch: Partial<PropertyFormInput>,
): Promise<LandlordProperty> {
  const existing = await getPropertyRow(landlordId, propertyId);
  const next = { ...propertyFromRow(existing), ...patch };
  validateLocationAndPhone(next);
  if (existing.listing_status === 'published') {
    // Occupied listings can still be edited. Do not require a vacant room again.
    const errors = publishValidationErrors(next);
    delete errors.rooms;
    if (Object.keys(errors).length) throw new Error(Object.values(errors).join(' '));
  }
  const existingPhotos = photosFromRow(existing.photo_paths, existing.cover_photo_path);
  const nextPhotos =
    patch.photos !== undefined
      ? await prepareListingPhotos(patch.photos, { landlordId, propertyId })
      : existingPhotos;
  const uploadedNow = nextPhotos.filter((photo) => !existingPhotos.includes(photo));

  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.description !== undefined) payload.description = patch.description.trim();
  if (patch.address !== undefined) payload.address = fullAddress(patch.address);
  if (patch.region !== undefined) payload.region = REGION;
  if (patch.city !== undefined) payload.city = CITY;
  if (patch.barangay !== undefined) payload.barangay = barangayName(patch.barangay) ?? '';
  if (patch.latitude !== undefined) payload.latitude = patch.latitude;
  if (patch.longitude !== undefined) payload.longitude = patch.longitude;
  if (patch.mapLocationSet !== undefined) payload.map_location_set = patch.mapLocationSet;
  if (patch.amenities !== undefined) payload.amenities = patch.amenities;
  if (patch.houseRules !== undefined) payload.house_rules = patch.houseRules;
  if (patch.contactName !== undefined) payload.contact_name = patch.contactName.trim();
  if (patch.contactPhone !== undefined) payload.contact_phone = patch.contactPhone.trim();
  if (patch.contactEmail !== undefined) payload.contact_email = patch.contactEmail.trim();
  if (patch.photos !== undefined) {
    payload.photo_paths = nextPhotos;
    payload.cover_photo_path = nextPhotos[0] ?? null;
  }

  if (Object.keys(payload).length === 1) return propertyFromRow(existing);

  const { data, error } = await supabase
    .from('properties')
    .update(payload)
    .eq('id', propertyId)
    .eq('landlord_id', landlordId)
    .select(PROPERTY_SELECT)
    .maybeSingle<PropertyRow>();

  if (error) {
    if (uploadedNow.length > 0) await deleteListingPhotos(uploadedNow);
    throw serviceError(error, 'Could not update the property.');
  }
  if (!data) {
    if (uploadedNow.length > 0) await deleteListingPhotos(uploadedNow);
    throw new Error('That property could not be found or you do not have access to it.');
  }

  const removed = existingPhotos.filter((photo) => !nextPhotos.includes(photo));
  if (removed.length > 0) await deleteListingPhotos(removed);

  return propertyFromRow(data);
}

export async function setListingStatusRecord(
  landlordId: string,
  propertyId: string,
  status: ListingStatus,
): Promise<LandlordProperty> {
  const existing = await getPropertyRow(landlordId, propertyId);
  const current = listingStatusFromDb(existing.listing_status);
  if (current === status) return propertyFromRow(existing);

  assertTransition(current, status);
  if (status === 'Published') {
    assertPublishable(propertyFromRow(existing));
    if (!moderationAllowsDiscovery(existing.moderation_status)) {
      throw new Error(`Administrator review required (${existing.moderation_status}).`);
    }
  }

  const { data, error } = await supabase
    .from('properties')
    .update({
      listing_status: LISTING_STATUS_TO_DB[status],
      updated_at: new Date().toISOString(),
    })
    .eq('id', propertyId)
    .eq('landlord_id', landlordId)
    .eq('listing_status', existing.listing_status)
    .select(PROPERTY_SELECT)
    .maybeSingle<PropertyRow>();
  if (error) {
    throw serviceError(error, 'Could not change the listing status.');
  }
  if (!data) {
    throw new Error('That property could not be found or you do not have access to it.');
  }
  if (data.id !== propertyId || data.landlord_id !== landlordId || data.listing_status !== LISTING_STATUS_TO_DB[status]) {
    throw new Error('Listing status was not confirmed. Refresh and retry.');
  }
  return propertyFromRow(data);
}

export async function createRoomRecord(
  landlordId: string,
  propertyId: string,
  input: RoomFormInput,
): Promise<LandlordRoom> {
  await assertPropertyOwned(landlordId, propertyId);
  const normalized = normalizeRoomInput(input, null);
  await assertUniqueRoomLabel(propertyId, normalized.label, null);

  const roomId = input.id ?? Crypto.randomUUID();
  const photos = await prepareListingPhotos(input.photos ?? [], roomPhotoContext(landlordId, propertyId, roomId));

  const { data, error } = await supabase
    .from('rooms')
    .insert({
      id: roomId,
      property_id: propertyId,
      label: normalized.label,
      description: normalized.description,
      room_type: normalized.roomType,
      privacy: normalized.privacy,
      monthly_rent: normalized.rent,
      max_capacity: normalized.maxCapacity,
      availability: normalized.availability,
      furnishings: normalized.furnishings,
      photo_paths: photos,
    })
    .select('*')
    .single<RoomRow>();
  if (error) {
    await deleteListingPhotos(photos);
    throw serviceError(error, 'Could not add the room.');
  }
  return roomFromRow(data);
}

export async function updateRoomRecord(
  landlordId: string,
  propertyId: string,
  roomId: string,
  patch: Partial<RoomFormInput>,
): Promise<LandlordRoom> {
  await assertPropertyOwned(landlordId, propertyId);
  const existing = await getRoomRow(propertyId, roomId);
  const normalized = normalizeRoomInput(patch, existing);
  await assertUniqueRoomLabel(propertyId, normalized.label, roomId);

  const existingPhotos = photosFromRow(existing.photo_paths);
  const nextPhotos =
    patch.photos !== undefined
      ? await prepareListingPhotos(patch.photos, roomPhotoContext(landlordId, propertyId, roomId))
      : existingPhotos;
  const uploadedNow = nextPhotos.filter((photo) => !existingPhotos.includes(photo));

  const payload: Record<string, unknown> = {
    label: normalized.label,
    description: normalized.description,
    room_type: normalized.roomType,
    privacy: normalized.privacy,
    monthly_rent: normalized.rent,
    max_capacity: normalized.maxCapacity,
    availability: normalized.availability,
    furnishings: normalized.furnishings,
    updated_at: new Date().toISOString(),
  };
  if (patch.photos !== undefined) payload.photo_paths = nextPhotos;

  const { data, error } = await supabase
    .from('rooms')
    .update(payload)
    .eq('id', roomId)
    .eq('property_id', propertyId)
    .select('*')
    .maybeSingle<RoomRow>();
  if (error) {
    if (uploadedNow.length > 0) await deleteListingPhotos(uploadedNow);
    throw serviceError(error, 'Could not update the room.');
  }
  if (!data) {
    if (uploadedNow.length > 0) await deleteListingPhotos(uploadedNow);
    throw new Error('That room could not be found.');
  }

  const removed = existingPhotos.filter((photo) => !nextPhotos.includes(photo));
  if (removed.length > 0) await deleteListingPhotos(removed);

  return roomFromRow(data);
}

export async function deleteRoomRecord(
  landlordId: string,
  propertyId: string,
  roomId: string,
): Promise<void> {
  await assertPropertyOwned(landlordId, propertyId);
  const existing = await getRoomRow(propertyId, roomId);

  const [tenancy, request] = await Promise.all([
    supabase.from('tenancies').select('id').eq('room_id', roomId).limit(1).maybeSingle(),
    supabase.from('rental_requests').select('id').eq('room_id', roomId).limit(1).maybeSingle(),
  ]);
  if (tenancy.error) {
    throw serviceError(tenancy.error, 'Could not check the room history.');
  }
  if (request.error) {
    throw serviceError(request.error, 'Could not check the room requests.');
  }
  if (tenancy.data || request.data) {
    throw new Error(
      'This room still has tenant or rental-request records and cannot be removed. Keep the record or archive the property instead.',
    );
  }

  const { error } = await supabase
    .from('rooms')
    .delete()
    .eq('id', roomId)
    .eq('property_id', propertyId);
  if (error) {
    throw serviceError(error, 'Could not remove the room.');
  }

  await deleteListingPhotos(photosFromRow(existing.photo_paths));
}
