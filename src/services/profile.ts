/**
 * BoardPoint renter-contact service.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from '@/backend/config/supabase';
import { getAuthState, onAccountChange, useAuthSession } from '@/services/auth';

export type RenterContact = {
  mobile: string;
  emergencyContact: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelationship: string;
};

const EMPTY_CONTACT: RenterContact = { mobile: '', emergencyContact: '', emergencyContactName: '', emergencyContactPhone: '', emergencyContactRelationship: '' };
interface ContactRow { phone: string | null; emergency_contact: string | null; emergency_contact_name?: string | null; emergency_contact_phone?: string | null; emergency_contact_relationship?: string | null; }

let contact: RenterContact = EMPTY_CONTACT;
let loadedForUserId: string | null = null;
let loadRevision = 0;
const listeners = new Set<() => void>();
function emit(): void { for (const listener of listeners) listener(); }
function setContact(next: RenterContact): void { contact = next; emit(); }
function subscribe(listener: () => void): () => void { listeners.add(listener); return () => { listeners.delete(listener); }; }
function getSnapshot(): RenterContact { return contact; }
onAccountChange(() => {
  loadRevision++;
  loadedForUserId = null;
  setContact(EMPTY_CONTACT);
});

export function useRenterContact(): RenterContact {
  const { session } = useAuthSession();
  const userId = session?.user.id ?? null;
  const value = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  useEffect(() => {
    if (!userId) { loadedForUserId = null; setContact(EMPTY_CONTACT); return; }
    if (loadedForUserId !== userId) void loadContact(userId);
  }, [userId]);
  return userId && loadedForUserId === userId ? value : EMPTY_CONTACT;
}

function emergencySummary(name: string, phone: string, relationship: string): string {
  const whose = name && relationship ? `${name} (${relationship})` : name;
  return [whose, phone].filter(Boolean).join(' • ');
}
function contactFromRow(row: ContactRow): RenterContact {
  const name = row.emergency_contact_name ?? '';
  const phone = row.emergency_contact_phone ?? '';
  const relationship = row.emergency_contact_relationship ?? '';
  return { mobile: row.phone ?? '', emergencyContact: emergencySummary(name, phone, relationship) || (row.emergency_contact ?? ''), emergencyContactName: name, emergencyContactPhone: phone, emergencyContactRelationship: relationship };
}

async function loadContact(userId: string): Promise<void> {
  const revision = ++loadRevision;
  let row: ContactRow | null = null;
  const primary = await supabase.from('profiles').select('phone, emergency_contact, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship').eq('id', userId).maybeSingle<ContactRow>();
  if (primary.error) {
    const legacy = await supabase.from('profiles').select('phone, emergency_contact').eq('id', userId).maybeSingle<ContactRow>();
    if (legacy.error) { console.error('Unable to load profile contact details:', legacy.error); return; }
    row = legacy.data;
  } else { row = primary.data; }
  if (revision !== loadRevision || getAuthState().session?.user.id !== userId) return;
  loadedForUserId = userId;
  setContact(row ? contactFromRow(row) : EMPTY_CONTACT);
}

export async function saveRenterContact(next: RenterContact, expectedId?: string): Promise<void> {
  const userId = getAuthState().session?.user.id;
  if (!userId) throw new Error('Sign in before updating your profile.');
  if ((expectedId && expectedId !== userId) || loadedForUserId !== userId) {
    throw new Error('Load your contact details before saving. Reopen Edit Profile to retry.');
  }
  const name = next.emergencyContactName.trim();
  const phone = next.emergencyContactPhone.trim();
  const relationship = next.emergencyContactRelationship.trim();
  const summary = emergencySummary(name, phone, relationship) || next.emergencyContact.trim();

  const primary = await supabase.from('profiles').update({ phone: next.mobile.trim(), emergency_contact: summary, emergency_contact_name: name, emergency_contact_phone: phone, emergency_contact_relationship: relationship }).eq('id', userId);
  if (primary.error) {
    const missingColumn = primary.error.code === '42703' || /emergency_contact_(name|phone|relationship)/.test(primary.error.message);
    if (!missingColumn) throw primary.error;
    const legacy = await supabase.from('profiles').update({ phone: next.mobile.trim(), emergency_contact: summary }).eq('id', userId);
    if (legacy.error) throw legacy.error;
  }
  if (userId !== getAuthState().session?.user.id) return;
  loadRevision++;
  setContact({ mobile: next.mobile.trim(), emergencyContact: summary, emergencyContactName: name, emergencyContactPhone: phone, emergencyContactRelationship: relationship });
}
