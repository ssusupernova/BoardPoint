import { useEffect, useSyncExternalStore } from 'react';
import { randomUUID } from 'expo-crypto';
import { supabase } from '@/backend/config/supabase';
import { getAuthState, onAccountChange } from './auth';

export const AVATAR_BUCKET = 'profile-avatars';
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const lifetime = 3600;
const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export type PhotoKind = 'avatar' | 'cover';
export interface AvatarUploadInput { base64: string; mimeType?: string | null; fileName?: string | null }
export type CoverUploadInput = AvatarUploadInput;
export type AvatarState = { userId: string | null; path: string | null; url: string | null; loading: boolean; error: string | null };
export type CoverState = AvatarState;
const empty: AvatarState = { userId: null, path: null, url: null, loading: false, error: null };
const signedIn = (owner: string) => getAuthState().session?.user.id === owner;

export function imageBytes(value: string) {
  if (!value || value.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) throw new Error('Choose a valid image.');
  const size = value.length * 3 / 4 - (value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0);
  if (size > MAX_AVATAR_BYTES) throw new Error('Photos must be 5 MB or smaller.');
  const bytes = new Uint8Array(size);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let buffer = 0, bits = 0, offset = 0;
  for (const character of value) {
    if (character === '=') break;
    buffer = (buffer << 6) | alphabet.indexOf(character);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[offset++] = (buffer >> bits) & 255;
    }
  }
  return bytes.buffer;
}

// Separate stores keep a cover update from replacing or invalidating an avatar.
function photoStore(kind: PhotoKind) {
  const column = kind === 'avatar' ? 'avatar_path' : 'cover_photo_path';
  const other = kind === 'avatar' ? 'cover_photo_path' : 'avatar_path';
  const listeners = new Set<() => void>();
  let state = empty;
  let revision = 0;
  let writing: string | null = null;
  let renewal: ReturnType<typeof setTimeout> | undefined;
  const snapshot = () => state;
  const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
  function publish(next: AvatarState) {
    state = next;
    listeners.forEach(fn => fn());
  }
  onAccountChange(() => {
    revision++;
    clearTimeout(renewal);
    publish(empty);
  });
  async function load(owner: string) {
    if (!signedIn(owner)) return;
    const ticket = ++revision;
    clearTimeout(renewal);
    const previous = state.userId === owner ? state : empty;
    publish({ ...previous, userId: owner, loading: true });
    let path = previous.path;
    try {
      const { data, error } = await supabase.from('profiles').select('avatar_path,cover_photo_path').eq('id',owner).single();
      if (error) throw error;
      path = data[column] ?? null;
      const signed = path ? await supabase.storage.from(AVATAR_BUCKET).createSignedUrl(path,lifetime) : null;
      if (signed?.error) throw signed.error;
      if (ticket !== revision || !signedIn(owner)) return;
      publish({ userId:owner, path, url:signed?.data?.signedUrl ?? null, loading:false, error:null });
      if (path) renewal = setTimeout(() => void load(owner), (lifetime - 120) * 1000);
    } catch (cause) {
      if (ticket !== revision || !signedIn(owner)) return;
      publish({ userId:owner, path, url:previous.path === path ? previous.url : null, loading:false,
        error:cause instanceof Error ? cause.message : 'Unable to refresh photo.' });
    }
  }
  function usePhoto(userId: string | null) {
    const value = useSyncExternalStore(subscribe,snapshot,snapshot);
    useEffect(() => {
      if (userId && state.userId !== userId) void load(userId);
    }, [userId]);
    return userId && value.userId === userId ? value : empty;
  }
  async function change(input: AvatarUploadInput | null, owner = getAuthState().session?.user.id) {
    if (!owner || !signedIn(owner)) throw new Error('Sign in again to manage photos.');
    if (writing === owner) throw new Error('A photo is already being saved.');
    writing = owner;
    const bucket = supabase.storage.from(AVATAR_BUCKET);
    try {
      const { data, error } = await supabase.from('profiles').select('avatar_path,cover_photo_path').eq('id',owner).single();
      if (error) throw error;
      const previous: string | null = data[column];
      let path: string | null = null;
      if (input) {
        const mime = input.mimeType?.toLowerCase() || 'image/jpeg';
        if (!extensions[mime]) throw new Error('Choose a JPEG, PNG or WebP photo.');
        path = `${owner}/${kind}-${randomUUID()}.${extensions[mime]}`;
        const upload = await bucket.upload(path,imageBytes(input.base64),{contentType:mime,upsert:false});
        if (upload.error) throw upload.error;
      }
      // Compare the previous path so a stale editor cannot clear a replacement.
      const update = supabase.from('profiles').update({ [column]: path }).eq('id',owner);
      const result = await (previous == null ? update.is(column,null) : update.eq(column,previous))
        .select('id,avatar_path,cover_photo_path').single();
      if (result.error || result.data?.id !== owner || result.data[column] !== path) {
        if (path && result.status >= 400 && result.status < 500) await bucket.remove([path]);
        throw new Error(result.error?.message || 'Photo update was not confirmed. Please retry.');
      }
      await load(owner);
      if (previous?.startsWith(`${owner}/${kind}-`) && previous !== result.data[other] && signedIn(owner)) {
        await bucket.remove([previous]);
      }
      return path;
    } finally {
      if (writing === owner) writing = null;
    }
  }
  return { usePhoto, change, load };
}

const avatar = photoStore('avatar');
const cover = photoStore('cover');
export const useAvatarUrl = avatar.usePhoto;
export const useCoverUrl = cover.usePhoto;
export const uploadAvatar = async (input: AvatarUploadInput, owner?: string) => (await avatar.change(input,owner))!;
export const uploadCover = async (input: CoverUploadInput, owner?: string) => (await cover.change(input,owner))!;
export const removeAvatar = async (owner?: string) => { await avatar.change(null,owner); };
export const removeCover = async (owner?: string) => { await cover.change(null,owner); };
export const refreshPhoto = (kind: PhotoKind, owner: string) => (kind === 'avatar' ? avatar : cover).load(owner);
