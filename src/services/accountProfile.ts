/**
 * BoardPoint landlord-account profile service.
 *
 * Name and email are owned by the auth account (`@/services/auth`); phone and
 * profile photo are scoped to the current Supabase account.
 *
 * Also exposes:
 *  - an in-memory draft of unsaved profile edits, so the account screen can
 *    warn before signing out, and
 *  - `useAccountStanding`, which reads verification and account status from
 *    the signed-in user's Supabase records.
 */

import { useEffect, useState, useSyncExternalStore } from 'react';
import { supabase } from '@/backend/config/supabase';
import { getAuthState, onAccountChange, useAuthSession } from '@/services/auth';
import { useLandlordVerification } from '@/services/landlordVerification';
import type { AccountStatus, LandlordVerificationState } from '@/services/admin/types';

/** Extra account fields owned by the signed-in user's profile. */
export interface AccountProfile {
  error?: string;
  loading?: boolean;
  phone: string;
  photoUri: string | null;
}

/** Snapshot of profile edits that haven't been saved yet. */
export interface ProfileDraft {
  username?: string;
  fullName: string;
  email: string;
  phone: string;
  photoUri: string | null;
}

const EMPTY_PROFILE: AccountProfile = { phone: '', photoUri: null, loading: true };

/* -------------------------------------------------------------- store state */

const profiles = new Map<string, AccountProfile>();
const hydratedIds = new Set<string>();
const drafts = new Map<string, ProfileDraft>();
const listeners = new Set<() => void>();
let version = 0;
let loadId = 0;
onAccountChange(() => {
  loadId++;
  profiles.clear();
  drafts.clear();
  hydratedIds.clear();
  emit();
});

function emit(): void {
  version += 1;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): number {
  return version;
}

async function hydrateProfile(userId: string): Promise<void> {
  if (hydratedIds.has(userId)) return;
  hydratedIds.add(userId);
  const id = ++loadId;
  const { data, error } = await supabase.from('profiles').select('phone').eq('id', userId).single();
  if (id !== loadId || getAuthState().session?.user.id !== userId) return;
  if (error) hydratedIds.delete(userId);
  profiles.set(userId, { phone: data?.phone ?? '', photoUri: null, error: error?.message });
  emit();
}

/* --------------------------------------------------------------------- hooks */

/** Phone + profile photo for the signed-in account (empty until hydrated). */
export function useAccountProfile(userId: string | null): AccountProfile {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  useEffect(() => {
    if (userId) void hydrateProfile(userId);
  }, [userId]);
  return (userId && profiles.get(userId)) || EMPTY_PROFILE;
}

/** Unsaved profile edits for this account, or null when everything is saved. */
export function useProfileDraft(userId: string | null): ProfileDraft | null {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return (userId && drafts.get(userId)) || null;
}

/* ----------------------------------------------------------------- mutations */

export async function saveAccountProfile(
  userId: string,
  next: AccountProfile
): Promise<void> {
  if (getAuthState().session?.user.id !== userId) throw new Error('Account changed.');
  loadId++;
  profiles.set(userId, { phone: next.phone.trim(), photoUri: next.photoUri });
  emit();
}

/** Records (or clears) the unsaved-edits draft used by the logout warning. */
export function setProfileDraft(userId: string, draft: ProfileDraft | null): void {
  if (getAuthState().session?.user.id !== userId) return;
  const previous = drafts.get(userId) ?? null;
  if (!draft) {
    if (previous === null) return;
    drafts.delete(userId);
  } else {
    if (
      previous !== null
      && previous.username === draft.username
      && previous.fullName === draft.fullName
      && previous.email === draft.email
      && previous.phone === draft.phone
      && previous.photoUri === draft.photoUri
    ) {
      return;
    }
    drafts.set(userId, draft);
  }
  emit();
}

/* ------------------------------------------------------- verification status */

export interface AccountStanding {
  /** True while the admin database is still loading. */
  loading: boolean;
  verification: LandlordVerificationState;
  accountStatus: AccountStatus | null;
  suspensionReason: string | null;
  joinedAt: string | null;
  /** True when the signed-in Supabase profile exists. */
  linked: boolean;
  error: string | null;
}

interface ProfileStanding {
  userId: string | null;
  loaded: boolean;
  status: AccountStatus | null;
  linked: boolean;
  error: string | null;
}

const EMPTY_STANDING: ProfileStanding = {
  userId: null,
  loaded: false,
  status: null,
  linked: false,
  error: null,
};

function verificationState(
  status: string | null,
): LandlordVerificationState {
  switch (status) {
    case 'pending':
    case 'under_review':
      return 'pending';
    case 'more_information_requested':
      return 'info_requested';
    case 'approved':
      return 'verified';
    case 'rejected':
      return 'rejected';
    default:
      return 'unverified';
  }
}

/**
 * The signed-in landlord's account status and verification state are read from
 * their Supabase profile and verification application.
 */
export function useAccountStanding(email: string | null): AccountStanding {
  const { session } = useAuthSession();
  const normalizedEmail = (email ?? '').trim().toLowerCase();
  const userId = session?.user.email.toLowerCase() === normalizedEmail
    ? session.user.id
    : null;
  const verification = useLandlordVerification(userId ?? undefined);
  const [profile, setProfile] = useState<ProfileStanding>(EMPTY_STANDING);

  useEffect(() => {
    let active = true;
    if (userId) {
      void (async () => {
        try {
          const { data, error } = await supabase
            .from('profiles')
            .select('account_status')
            .eq('id', userId)
            .maybeSingle();
          if (!active) return;
          if (error) {
            console.error('Unable to load account standing:', error);
            setProfile({
              userId,
              loaded: true,
              status: null,
              linked: false,
              error: `Unable to load account standing: ${error.message}`,
            });
            return;
          }
          setProfile({
            userId,
            loaded: true,
            status: data
              ? data.account_status === 'suspended' ? 'suspended' : 'active'
              : null,
            linked: Boolean(data),
            error: null,
          });
        } catch (error) {
          if (!active) return;
          const message = error instanceof Error ? error.message : 'Unable to load account standing.';
          console.error('Unable to load account standing:', error);
          setProfile({ userId, loaded: true, status: null, linked: false, error: message });
        }
      })();
    }

    return () => {
      active = false;
    };
  }, [userId]);

  return {
    loading: Boolean(userId) && (!profile.loaded || profile.userId !== userId || verification.loading),
    verification: verificationState(verification.status),
    accountStatus: profile.userId === userId ? profile.status : null,
    suspensionReason: null,
    joinedAt: null,
    linked: profile.userId === userId && profile.linked,
    error: profile.userId === userId ? profile.error : null,
  };
}
