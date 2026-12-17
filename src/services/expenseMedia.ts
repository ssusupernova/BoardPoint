import { randomUUID } from 'expo-crypto';
import { supabase } from '@/backend/config/supabase';
import { getAuthState } from './auth';
import { imageBytes } from './avatar';

// A utility bill may contain private contact details. Never use property-media.
export const expenseBucket = process.env.EXPO_PUBLIC_EXPENSE_ATTACHMENTS_BUCKET?.trim();

export async function uploadExpensePhoto(propertyId: string, base64: string, mimeType: string) {
  const owner = getAuthState().session?.user;
  if (!owner || owner.role !== 'landlord') throw new Error('Sign in as the property owner.');
  if (!expenseBucket) throw new Error('Private bill attachment storage is not configured.');
  const ext = new Map([['image/jpeg','jpg'],['image/png','png'],['image/webp','webp']]).get(mimeType);
  if (!ext) throw new Error('Choose a JPEG, PNG or WebP bill photo.');
  const path = `${owner.id}/${propertyId}/${randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(expenseBucket).upload(path, imageBytes(base64), { contentType: mimeType, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

export async function expensePhotoUrl(path: string) {
  const owner = getAuthState().session?.user;
  if (!owner || owner.role !== 'landlord' || !expenseBucket || !path.startsWith(`${owner.id}/`)) return null;
  const { data, error } = await supabase.storage.from(expenseBucket).createSignedUrl(path, 3600);
  return !error && getAuthState().session?.user.id === owner.id ? data.signedUrl : null;
}
