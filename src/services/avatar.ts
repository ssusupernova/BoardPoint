/**
 * BoardPoint profile-photo service.
 *
 * Avatars live in the private `profile-avatars` bucket under
 * `<auth uid>/avatar-<timestamp>.<ext>` so storage policies can scope every
 * read and write to the signed-in user. The profile row only stores the object
 * path (`avatar_path`); the app displays a short-lived signed URL that is
 * resolved on demand.
 *
 * The bucket, column and policies are provisioned by a reviewed migration. If
 * they are not present yet, `useAvatarUrl` simply resolves to no image and the
 * initials fallback keeps rendering.
 */

import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from '@/backend/config/supabase';
import { onAccountChange } from '@/services/auth';

export const AVATAR_BUCKET = 'profile-avatars';
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const SIGNED_URL_SECONDS = 60 * 60;
const COVER_COLUMN = 'cover_photo_path';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export interface AvatarUploadInput {
  base64: string;
  mimeType?: string | null;
  fileName?: string | null;
}

export interface AvatarState {
  userId: string | null;
  path: string | null;
  url: string | null;
  loading: boolean;
  error: string | null;
}

let state: AvatarState = {
  userId: null,
  path: null,
  url: null,
  loading: false,
  error: null,
};
let requestId = 0;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function setState(next: AvatarState): void {
  state = next;
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AvatarState {
  return state;
}

async function resolveAvatar(userId: string, path: string | null): Promise<void> {
  const currentRequest = ++requestId;
  if (!path) {
    setState({ userId, path: null, url: null, loading: false, error: null });
    return;
  }

  const { data, error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .createSignedUrl(path, SIGNED_URL_SECONDS);
  if (currentRequest !== requestId) return;

  if (error || !data?.signedUrl) {
    setState({
      userId,
      path,
      url: null,
      loading: false,
      error: error?.message ?? 'Could not load your profile photo.',
    });
    return;
  }

  setState({ userId, path, url: data.signedUrl, loading: false, error: null });
}

async function loadAvatar(userId: string): Promise<void> {
  const currentRequest = ++requestId;
  setState({ userId, path: null, url: null, loading: true, error: null });

  const { data, error } = await supabase
    .from('profiles')
    .select('avatar_path')
    .eq('id', userId)
    .maybeSingle<{ avatar_path: string | null }>();

  if (currentRequest !== requestId) return;

  if (error) {
    // The column may not exist yet; treat that as "no avatar" rather than an
    // error the user needs to see.
    setState({ userId, path: null, url: null, loading: false, error: null });
    return;
  }

  await resolveAvatar(userId, data?.avatar_path ?? null);
}

/** Signed URL for the signed-in user's avatar (or the given account's). */
export function useAvatarUrl(userId: string | null): {
  url: string | null;
  loading: boolean;
  error: string | null;
} {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (!userId) {
      requestId += 1;
      setState({ userId: null, path: null, url: null, loading: false, error: null });
      return;
    }
    if (snapshot.userId !== userId) void loadAvatar(userId);
  }, [userId, snapshot.userId]);

  const fresh = snapshot.userId === userId;
  return {
    url: fresh ? snapshot.url : null,
    loading: userId ? !fresh || snapshot.loading : false,
    error: fresh ? snapshot.error : null,
  };
}

function decodeBase64(value: string): ArrayBuffer {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw new Error('The selected image data is invalid.');
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const padding = value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0;
  const output = new Uint8Array(Math.floor((value.length * 3) / 4) - padding);
  let buffer = 0;
  let bits = 0;
  let offset = 0;
  for (const character of value) {
    if (character === '=') break;
    const index = alphabet.indexOf(character);
    if (index < 0) continue;
    buffer = (buffer << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output[offset] = (buffer >> bits) & 0xff;
      offset += 1;
    }
  }
  return output.buffer.slice(0, offset);
}

/**
 * Upload a new profile photo and point the profile at it. Returns the storage
 * path. Rejects with a friendly message for unsupported or oversized images.
 */
export async function uploadAvatar(input: AvatarUploadInput): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user.id;
  if (!userId) throw new Error('Sign in before changing your profile photo.');

  const mime = (input.mimeType ?? '').toLowerCase() || 'image/jpeg';
  const extension = MIME_EXTENSIONS[mime];
  if (!extension) {
    throw new Error('Profile photos must be JPEG, PNG, or WebP images.');
  }

  const bytes = decodeBase64(input.base64);
  if (bytes.byteLength === 0) {
    throw new Error('That photo is empty. Choose a different image.');
  }
  if (bytes.byteLength > MAX_AVATAR_BYTES) {
    throw new Error('Profile photos must be 5 MB or smaller.');
  }

  const path = `${userId}/avatar-${Date.now()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, bytes, { contentType: mime, upsert: false });
  if (uploadError) throw uploadError;

  const { data: profile } = await supabase
    .from('profiles')
    .select('avatar_path')
    .eq('id', userId)
    .maybeSingle<{ avatar_path: string | null }>();
  const previousPath = profile?.avatar_path ?? null;

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_path: path })
    .eq('id', userId);

  if (updateError) {
    // Roll back the orphaned upload so a failed save doesn't leave clutter.
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    throw updateError;
  }

  if (previousPath && previousPath !== path) {
    await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
  }

  await resolveAvatar(userId, path);
  return path;
}

/** Remove the custom profile photo and restore the initials avatar. */
export async function removeAvatar(): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user.id;
  if (!userId) throw new Error('Sign in before changing your profile photo.');

  const { data: profile, error: selectError } = await supabase
    .from('profiles')
    .select('avatar_path')
    .eq('id', userId)
    .maybeSingle<{ avatar_path: string | null }>();
  if (selectError) {
    if (selectError.code === '42703' || selectError.message.includes('avatar_path')) {
      await resolveAvatar(userId, null);
      return;
    }
    throw selectError;
  }
  const previousPath = profile?.avatar_path ?? null;

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_path: null })
    .eq('id', userId);
  if (updateError) throw updateError;

  if (previousPath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
  }

  await resolveAvatar(userId, null);
}

/* ------------------------------------------------------------ cover photo */

/**
 * Profile cover photos reuse the private `profile-avatars` bucket under
 * `<auth uid>/cover-<timestamp>.<ext>`. The existing folder-scoped storage
 * policies already restrict reads/writes to the owner, so no new bucket or
 * policy is required. The profile row stores the object path in the
 * `cover_photo_path` column (see the reviewed migration); when the column is
 * absent the service degrades to "no cover" instead of surfacing an error.
 */

export interface CoverUploadInput {
  base64: string;
  mimeType?: string | null;
  fileName?: string | null;
}

export interface CoverState {
  userId: string | null;
  path: string | null;
  url: string | null;
  loading: boolean;
  error: string | null;
}

let coverState: CoverState = {
  userId: null,
  path: null,
  url: null,
  loading: false,
  error: null,
};
let coverRequestId = 0;
const coverListeners = new Set<() => void>();
onAccountChange(() => {
  requestId++;
  coverRequestId++;
  setState({ userId: null, path: null, url: null, loading: false, error: null });
  setCoverState({ userId: null, path: null, url: null, loading: false, error: null });
});

function emitCover(): void {
  for (const listener of coverListeners) listener();
}

function setCoverState(next: CoverState): void {
  coverState = next;
  emitCover();
}

function subscribeCover(listener: () => void): () => void {
  coverListeners.add(listener);
  return () => {
    coverListeners.delete(listener);
  };
}

function getCoverSnapshot(): CoverState {
  return coverState;
}

function missingCoverColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST204' ||
    /cover_photo_path/i.test(error.message ?? '') ||
    /column .* does not exist/i.test(error.message ?? '')
  );
}

async function resolveCover(userId: string, path: string | null): Promise<void> {
  const currentRequest = ++coverRequestId;
  if (!path) {
    setCoverState({ userId, path: null, url: null, loading: false, error: null });
    return;
  }

  const { data, error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .createSignedUrl(path, SIGNED_URL_SECONDS);
  if (currentRequest !== coverRequestId) return;

  if (error || !data?.signedUrl) {
    setCoverState({
      userId,
      path,
      url: null,
      loading: false,
      error: error?.message ?? 'Could not load your cover photo.',
    });
    return;
  }

  setCoverState({ userId, path, url: data.signedUrl, loading: false, error: null });
}

async function loadCover(userId: string): Promise<void> {
  const currentRequest = ++coverRequestId;
  setCoverState({ userId, path: null, url: null, loading: true, error: null });

  const { data, error } = await supabase
    .from('profiles')
    .select(COVER_COLUMN)
    .eq('id', userId)
    .maybeSingle<{ cover_photo_path: string | null }>();

  if (currentRequest !== coverRequestId) return;

  if (error) {
    // Column may not be provisioned yet; treat as "no cover".
    setCoverState({ userId, path: null, url: null, loading: false, error: null });
    return;
  }

  await resolveCover(userId, data?.cover_photo_path ?? null);
}

/** Signed URL for the signed-in user's cover photo (or the given account's). */
export function useCoverUrl(userId: string | null): {
  url: string | null;
  loading: boolean;
  error: string | null;
} {
  const snapshot = useSyncExternalStore(subscribeCover, getCoverSnapshot, getCoverSnapshot);

  useEffect(() => {
    if (!userId) {
      coverRequestId += 1;
      setCoverState({ userId: null, path: null, url: null, loading: false, error: null });
      return;
    }
    if (snapshot.userId !== userId) void loadCover(userId);
  }, [userId, snapshot.userId]);

  const fresh = snapshot.userId === userId;
  return {
    url: fresh ? snapshot.url : null,
    loading: userId ? !fresh || snapshot.loading : false,
    error: fresh ? snapshot.error : null,
  };
}

function validateImage(input: CoverUploadInput, label: string): {
  mime: string;
  bytes: ArrayBuffer;
} {
  const mime = (input.mimeType ?? '').toLowerCase() || 'image/jpeg';
  const extension = MIME_EXTENSIONS[mime];
  if (!extension) {
    throw new Error(`${label} must be a JPEG, PNG, or WebP image.`);
  }
  const bytes = decodeBase64(input.base64);
  if (bytes.byteLength === 0) {
    throw new Error(`That ${label.toLowerCase()} is empty. Choose a different image.`);
  }
  if (bytes.byteLength > MAX_AVATAR_BYTES) {
    throw new Error(`${label} must be 5 MB or smaller.`);
  }
  return { mime, bytes };
}

/**
 * Upload/replace the profile cover photo, point `cover_photo_path` at it, and
 * remove the previous object. Rejects (and rolls back the new object) unless
 * both the upload and the profile update succeed.
 */
export async function uploadCover(input: CoverUploadInput): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user.id;
  if (!userId) throw new Error('Sign in before changing your cover photo.');

  const { mime, bytes } = validateImage(input, 'Cover photos');
  const extension = MIME_EXTENSIONS[mime];
  const path = `${userId}/cover-${Date.now()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, bytes, { contentType: mime, upsert: false });
  if (uploadError) throw uploadError;

  const { data: profile, error: selectError } = await supabase
    .from('profiles')
    .select(COVER_COLUMN)
    .eq('id', userId)
    .maybeSingle<{ cover_photo_path: string | null }>();
  if (selectError && missingCoverColumn(selectError)) {
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    throw new Error(
      'Cover photos are not available right now because the database cover-photo column is unavailable.',
    );
  }
  const previousPath = profile?.cover_photo_path ?? null;

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ cover_photo_path: path })
    .eq('id', userId);

  if (updateError) {
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    if (missingCoverColumn(updateError)) {
      throw new Error(
        'Cover photos are not available right now because the database cover-photo column is unavailable.',
      );
    }
    throw updateError;
  }

  if (previousPath && previousPath !== path) {
    await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
  }

  await resolveCover(userId, path);
  return path;
}

/** Remove the custom cover photo and restore the default BoardPoint cover. */
export async function removeCover(): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user.id;
  if (!userId) throw new Error('Sign in before changing your cover photo.');

  const { data: profile, error: selectError } = await supabase
    .from('profiles')
    .select(COVER_COLUMN)
    .eq('id', userId)
    .maybeSingle<{ cover_photo_path: string | null }>();
  if (selectError && missingCoverColumn(selectError)) {
    throw new Error(
      'Cover photos are not available right now because the database cover-photo column is unavailable.',
    );
  }
  const previousPath = profile?.cover_photo_path ?? null;

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ cover_photo_path: null })
    .eq('id', userId);
  if (updateError) {
    if (missingCoverColumn(updateError)) {
      throw new Error(
        'Cover photos are not available right now because the database cover-photo column is unavailable.',
      );
    }
    throw updateError;
  }

  if (previousPath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
  }

  await resolveCover(userId, null);
}

