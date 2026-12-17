import * as Crypto from 'expo-crypto';
import { supabase } from '@/backend/config/supabase';
import { onAccountChange } from './auth';

/**
 * Listing photos live in a dedicated Storage bucket. The database only ever
 * stores the object path (for example `<landlord>/<property>/photos/<uuid>.jpg`);
 * display URLs are derived at render time.
 *
 * The bucket is public because listing photos are non-sensitive and are meant to
 * be shown to renters on published listings. Writes are still locked to the
 * landlord's own folder by the Storage policies in the companion migration.
 */
export const PROPERTY_MEDIA_BUCKET = 'property-media';
export const MAX_LISTING_PHOTO_BYTES = 8 * 1024 * 1024;
export const LISTING_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

type ListingPhotoMimeType = (typeof LISTING_PHOTO_MIME_TYPES)[number];

const ALLOWED_MIME_TYPES = new Set<string>(LISTING_PHOTO_MIME_TYPES);
const LOCAL_URI_PATTERN = /^(file|content|ph|assets-library|blob|data):/i;
const REMOTE_URI_PATTERN = /^https?:\/\//i;
const PUBLIC_URL_MARKER = `/storage/v1/object/public/${PROPERTY_MEDIA_BUCKET}/`;
const SIGNED_URL_MARKER = `/storage/v1/object/sign/${PROPERTY_MEDIA_BUCKET}/`;

interface PickedListingPhoto {
  base64: string;
  mimeType?: string | null;
  fileName?: string | null;
}

export interface ListingPhotoContext {
  landlordId: string;
  propertyId: string;
  roomId?: string;
}

const pickedPhotos = new Map<string, PickedListingPhoto>();
onAccountChange(() => pickedPhotos.clear());

/**
 * Image pickers keep the preview on the local URI, so remember the encoded
 * bytes until the form is saved. The entry is removed after a successful upload.
 */
export function registerPickedListingPhoto(
  uri: string,
  photo: PickedListingPhoto,
): void {
  if (!uri || !photo.base64) return;
  pickedPhotos.set(uri, photo);
}

export function forgetPickedListingPhoto(uri: string): void {
  pickedPhotos.delete(uri);
}

export function isLocalListingPhoto(uri: string): boolean {
  return LOCAL_URI_PATTERN.test(uri);
}

/**
 * Turns a stored object path into a displayable URL. Local preview URIs and
 * already-resolved URLs are returned unchanged so forms can mix both while
 * editing.
 */
export function listingPhotoPublicUrl(
  photo: string | null | undefined,
): string | undefined {
  if (!photo) return undefined;
  if (LOCAL_URI_PATTERN.test(photo) || REMOTE_URI_PATTERN.test(photo)) return photo;
  const { data } = supabase.storage.from(PROPERTY_MEDIA_BUCKET).getPublicUrl(photo);
  return data.publicUrl;
}

/** Extracts the object path from a stored path or a Supabase Storage URL. */
export function listingPhotoPath(photo: string): string | null {
  if (!photo) return null;
  if (!REMOTE_URI_PATTERN.test(photo)) return photo;
  const marker = photo.includes(PUBLIC_URL_MARKER)
    ? PUBLIC_URL_MARKER
    : photo.includes(SIGNED_URL_MARKER)
      ? SIGNED_URL_MARKER
      : null;
  if (!marker) return null;
  const rest = photo.slice(photo.indexOf(marker) + marker.length).split('?')[0];
  return decodeURIComponent(rest);
}

function normalizeMimeType(
  mimeType: string | null | undefined,
  fileName: string | null | undefined,
  uri: string,
): string {
  const declared = (mimeType ?? '').trim().toLowerCase();
  if (declared) return declared === 'image/jpg' ? 'image/jpeg' : declared;

  const name = (fileName ?? uri).split('?')[0].toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function fileExtension(mimeType: ListingPhotoMimeType): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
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

/** Uploads one freshly picked photo and returns its stored object path. */
export async function uploadListingPhoto(
  uri: string,
  context: ListingPhotoContext,
): Promise<string> {
  const picked = pickedPhotos.get(uri);
  if (!picked) {
    throw new Error(
      'That photo can no longer be uploaded. Remove it and choose the photo again.',
    );
  }

  const mimeType = normalizeMimeType(picked.mimeType, picked.fileName, uri);
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error('Photos must be JPEG, PNG, or WebP images.');
  }

  const bytes = decodeBase64(picked.base64);
  if (bytes.byteLength === 0) {
    throw new Error('That photo is empty. Choose a different image.');
  }
  if (bytes.byteLength > MAX_LISTING_PHOTO_BYTES) {
    throw new Error('Photos must be 8 MB or smaller.');
  }

  const folder = context.roomId
    ? `${context.landlordId}/${context.propertyId}/rooms/${context.roomId}`
    : `${context.landlordId}/${context.propertyId}/photos`;
  const path = `${folder}/${Crypto.randomUUID()}.${fileExtension(mimeType as ListingPhotoMimeType)}`;

  const { error } = await supabase.storage
    .from(PROPERTY_MEDIA_BUCKET)
    .upload(path, bytes, {
      contentType: mimeType,
      cacheControl: '3600',
      upsert: false,
    });
  if (error) throw new Error(`Could not upload the photo: ${error.message}`);

  pickedPhotos.delete(uri);
  return path;
}

/**
 * Normalizes a mixed photo array (existing object paths, resolved URLs, and
 * newly picked local URIs) into object paths, uploading anything local.
 */
export async function prepareListingPhotos(
  photos: string[],
  context: ListingPhotoContext,
): Promise<string[]> {
  const prepared: string[] = [];
  const uploaded: string[] = [];

  try {
    for (const photo of photos) {
      if (!photo) continue;

      if (isLocalListingPhoto(photo)) {
        const path = await uploadListingPhoto(photo, context);
        uploaded.push(path);
        if (!prepared.includes(path)) prepared.push(path);
        continue;
      }

      const path = listingPhotoPath(photo);
      if (!path) {
        throw new Error(
          'One of the selected photos is not a BoardPoint upload. Remove it and choose the photo again.',
        );
      }
      if (!prepared.includes(path)) prepared.push(path);
    }
  } catch (error) {
    // Do not leave partially uploaded photos orphaned in Storage.
    if (uploaded.length > 0) await deleteListingPhotos(uploaded);
    throw error;
  }

  return prepared;
}

/** Best-effort removal of photo objects that are no longer referenced. */
export async function deleteListingPhotos(photos: string[]): Promise<void> {
  const paths = new Set<string>();
  for (const photo of photos) {
    if (!photo || isLocalListingPhoto(photo)) continue;
    const path = listingPhotoPath(photo);
    if (path) paths.add(path);
  }
  if (paths.size === 0) return;

  const { error } = await supabase.storage
    .from(PROPERTY_MEDIA_BUCKET)
    .remove([...paths]);
  if (error) {
    console.warn('Unable to remove unused listing photos:', error.message);
  }
}
