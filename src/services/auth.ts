import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
  type Session as SupabaseSession,
} from '@supabase/supabase-js';
import { setAuthPersistence, supabase } from '@/backend/config/supabase';

export type UserRole = 'user' | 'renter' | 'landlord' | 'super_admin';

export class AuthNotConfiguredError extends Error {
  constructor(feature: string) {
    super(`${feature} isn't configured in Supabase yet.`);
    this.name = 'AuthNotConfiguredError';
  }
}

export interface SignInCredentials {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface AuthSession {
  user: {
    id: string;
    fullName: string;
    email: string;
    username: string;
    role: UserRole;
  };
}

export interface SignUpCredentials {
  fullName: string;
  username: string;
  email: string;
  password: string;
  role?: 'renter' | 'landlord';
  /** Renter personal contact number (stored in profiles.phone). */
  phone?: string;
  /** Renter-only emergency contact, persisted to the profile on signup. */
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;
}

export interface AuthState {
  session: AuthSession | null;
  hydrated: boolean;
  error: string | null;
}

export interface AuthService {
  signIn(credentials: SignInCredentials): Promise<AuthSession>;
  signInWithGoogle(): Promise<AuthSession>;
  signUp(credentials: SignUpCredentials): Promise<AuthSession | null>;
  resendConfirmationEmail(email: string): Promise<void>;
  resetPassword(identifier: string): Promise<void>;
  signOut(): Promise<void>;
  updateProfile(updates: { fullName?: string }): Promise<void>;
  updateUsername(username: string): Promise<void>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  updateEmail(newEmail: string, currentPassword: string): Promise<void>;
}

interface ProfileRow {
  role: 'renter' | 'landlord' | 'super_admin';
  full_name: string;
  username: string | null;
  account_status: 'active' | 'suspended' | 'deactivated';
}

interface UsernameAuthResponse {
  session?: {
    access_token: string;
    refresh_token: string;
  };
  ok?: boolean;
}

let authState: AuthState = { session: null, hydrated: false, error: null };
let authRevision = 0;
const listeners = new Set<() => void>();

function setAuthState(next: AuthState): void {
  authState = next;
  for (const listener of listeners) listener();
}

function subscribeAuth(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getAuthState(): AuthState {
  return authState;
}

export function useAuthSession(): AuthState {
  return useSyncExternalStore(subscribeAuth, getAuthState, getAuthState);
}

const PROFILE_COLUMNS = 'role, full_name, username, account_status';
const profileRequests = new Map<string, Promise<AuthSession>>();

async function fetchProfileRow(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle<ProfileRow>();

  if (error) {
    console.error('Unable to read the BoardPoint profile:', error);
    throw new Error(
      'We couldnâ€™t load your BoardPoint profile right now. Please try again in a moment.',
    );
  }

  return data ?? null;
}

/**
 * Recreates the signed-in user's profile if (and only if) it is missing.
 *
 * The `ensure_my_profile` database function is SECURITY DEFINER but derives the
 * user id from `auth.uid()` and never overwrites an existing row, so it cannot
 * be used to create profiles for other accounts or to elevate a role. This
 * covers accounts created before the profile trigger existed, and signups whose
 * trigger insert failed.
 */
async function ensureProfileExists(): Promise<void> {
  const { error } = await supabase.rpc('ensure_my_profile');
  if (error) {
    console.error('Unable to create the missing BoardPoint profile:', error);
    throw new Error(
      'We couldnâ€™t find a BoardPoint profile for this account. Please contact BoardPoint support so we can restore it.',
    );
  }
}

async function toBoardPointSession(session: SupabaseSession): Promise<AuthSession> {
  let data = await fetchProfileRow(session.user.id);

  if (!data) {
    await ensureProfileExists();
    data = await fetchProfileRow(session.user.id);
  }

  if (!data) {
    throw new Error(
      'We couldnâ€™t find a BoardPoint profile for this account. Please contact BoardPoint support so we can restore it.',
    );
  }
  if (data.account_status !== 'active') {
    throw new Error('This account is not active. Contact BoardPoint support.');
  }
  if (!session.user.email) {
    throw new Error('The signed-in account does not have a verified email address.');
  }

  return {
    user: {
      id: session.user.id,
      fullName: data.full_name,
      email: session.user.email,
      username: data.username ?? '',
      role: data.role,
    },
  };
}

/**
 * Deduplicates concurrent profile loads for the same user. The auth listener
 * and the sign-in/sign-up flows can both request the profile for the same
 * session at the same time; they now share a single query instead of racing.
 */
function loadBoardPointSession(session: SupabaseSession): Promise<AuthSession> {
  const userId = session.user.id;
  const pending = profileRequests.get(userId);
  if (pending) return pending;

  const request = toBoardPointSession(session).finally(() => {
    if (profileRequests.get(userId) === request) profileRequests.delete(userId);
  });
  profileRequests.set(userId, request);
  return request;
}

async function refreshAuthSession(): Promise<void> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  await syncAuthState(data.session);
}

const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;

function metadataString(
  metadata: Record<string, unknown> | undefined,
  key: string,
): string {
  const value = metadata?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Copies emergency-contact details captured at signup from auth metadata into
 * the profile. The database trigger does this at insert time; this fallback
 * covers older projects where the trigger has not been updated yet, and only
 * fills columns that are still empty. Best-effort: never blocks sign-in.
 */
async function syncEmergencyContactFromMetadata(): Promise<void> {
  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return;

    const metadata = userData.user.user_metadata as Record<string, unknown> | undefined;
    const name = metadataString(metadata, 'emergency_contact_name');
    const phone = metadataString(metadata, 'emergency_contact_phone');
    const relationship = metadataString(metadata, 'emergency_contact_relationship');
    if (!name && !phone && !relationship) return;

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select(
        'emergency_contact_name, emergency_contact_phone, emergency_contact_relationship',
      )
      .eq('id', userData.user.id)
      .maybeSingle<{
        emergency_contact_name: string | null;
        emergency_contact_phone: string | null;
        emergency_contact_relationship: string | null;
      }>();
    if (profileError || !profile) return;

    const updates: Record<string, string> = {};
    if (!profile.emergency_contact_name && name) updates.emergency_contact_name = name;
    if (!profile.emergency_contact_phone && phone) updates.emergency_contact_phone = phone;
    if (!profile.emergency_contact_relationship && relationship) {
      updates.emergency_contact_relationship = relationship;
    }
    if (Object.keys(updates).length === 0) return;

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userData.user.id);
    if (error) console.warn('Emergency contact metadata was not synced:', error.message);
  } catch (error) {
    console.warn('Emergency contact metadata was not synced:', error);
  }
}

async function syncAuthState(session: SupabaseSession | null): Promise<void> {
  const revision = ++authRevision;
  if (!session) {
    setAuthState({ session: null, hydrated: true, error: null });
    return;
  }

  try {
    const boardPointSession = await loadBoardPointSession(session);
    if (revision === authRevision) {
      setAuthState({ session: boardPointSession, hydrated: true, error: null });
    }
  } catch (error) {
    if (revision !== authRevision) return;
    const message = error instanceof Error ? error.message : 'Unable to load your profile.';
    console.error('Unable to restore the Supabase session:', error);
    setAuthState({ session: null, hydrated: true, error: message });
  }
}

let revalidatingAccount = false;

async function revalidateAccountStatus(): Promise<void> {
  const session = authState.session;
  if (!session || revalidatingAccount) return;

  revalidatingAccount = true;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('account_status')
      .eq('id', session.user.id)
      .maybeSingle<Pick<ProfileRow, 'account_status'>>();
    if (error) {
      console.warn('Unable to revalidate the account status:', error);
      return;
    }
    if (data && data.account_status !== 'active') {
      await supabase.auth.signOut();
      setAuthState({
        session: null,
        hydrated: true,
        error: 'This account is not active. Contact BoardPoint support.',
      });
    }
  } catch (error) {
    console.warn('Unable to revalidate the account status:', error);
  } finally {
    revalidatingAccount = false;
  }
}

supabase.auth.onAuthStateChange((_event, session) => {
  void Promise.resolve().then(() => syncAuthState(session));
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') void revalidateAccountStatus();
});

void supabase.auth
  .getSession()
  .then(({ data, error }) => {
    if (error) throw error;
    return syncAuthState(data.session);
  })
  .catch((error: unknown) => {
    console.error('Unable to restore the Supabase session:', error);
    setAuthState({
      session: null,
      hydrated: true,
      error: error instanceof Error ? error.message : 'Unable to restore your session.',
    });
  });

function functionErrorStatus(error: FunctionsHttpError): number {
  const status = error.context?.status;
  return typeof status === 'number' ? status : 0;
}

function toUsernameSignInError(error: unknown): Error {
  if (error instanceof FunctionsFetchError) {
    return new Error(
      'We couldnâ€™t reach the username sign-in service. Check your connection, or sign in with your email instead.',
    );
  }
  if (error instanceof FunctionsRelayError) {
    return new Error('The sign-in service is temporarily unavailable. Please try again.');
  }
  if (error instanceof FunctionsHttpError) {
    const status = functionErrorStatus(error);
    if (status === 401) return new Error('Invalid username or password.');
    if (status === 429) {
      return new Error('Too many sign-in attempts. Please wait a few minutes and try again.');
    }
    if (status === 404) {
      return new Error(
        'Username sign-in is not available right now. Sign in with your email or try again later.',
      );
    }
    if (status >= 500) {
      return new Error('The sign-in service is temporarily unavailable. Please try again.');
    }
    return new Error('Enter a valid username and password.');
  }

  const message = error instanceof Error ? error.message.toLowerCase() : '';
  if (message.includes('failed to fetch') || message.includes('network')) {
    return new Error(
      'We couldnâ€™t reach the sign-in service. Check your connection and try again.',
    );
  }
  return new Error('We couldnâ€™t sign you in right now. Please try again.');
}

function toPasswordResetError(error: unknown): Error {
  if (error instanceof FunctionsFetchError) {
    return new Error(
      'We couldnâ€™t reach the password recovery service. Check your connection and try again.',
    );
  }
  if (error instanceof FunctionsRelayError) {
    return new Error('The password recovery service is temporarily unavailable.');
  }
  if (error instanceof FunctionsHttpError) {
    const status = functionErrorStatus(error);
    if (status === 429) {
      return new Error('Too many attempts. Please wait a few minutes and try again.');
    }
    if (status === 404) {
      return new Error('Password recovery is not available right now. Please try again later.');
    }
    if (status >= 500) {
      return new Error('The password recovery service is temporarily unavailable.');
    }
  }
  return new Error('We couldnâ€™t send the password reset email right now. Please try again.');
}

function toConfirmationResendError(error: {
  message?: string;
  status?: number;
  code?: string;
}): Error {
  const message = error.message?.toLowerCase() ?? '';
  if (error.status === 429 || message.includes('rate limit')) {
    return new Error(
      'Too many confirmation emails were requested recently. Please wait a few minutes and try again.',
    );
  }
  if (message.includes('already confirmed') || message.includes('already been confirmed')) {
    return new Error('This email is already confirmed. Please sign in instead.');
  }
  if (message.includes('user not found') || error.code === 'user_not_found') {
    return new Error(
      'We couldnâ€™t find an unconfirmed account for that email. Double-check the address, sign in, or create an account.',
    );
  }
  return new Error(
    error.message || 'We couldnâ€™t resend the confirmation email right now. Please try again.',
  );
}

function toEmailSignInError(error: {
  message?: string;
  status?: number;
  code?: string;
}): Error {
  const message = error.message?.toLowerCase() ?? '';
  const code = error.code?.toLowerCase() ?? '';
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return new Error(
      'Confirm your email address before signing in. Check your inbox for the confirmation link, or request a new one from the sign-up page.',
    );
  }
  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
    return new Error(
      'Invalid email or password. If you just registered, make sure you confirmed the email we sent before signing in.',
    );
  }
  if (error.status === 429 || message.includes('too many')) {
    return new Error('Too many sign-in attempts. Please wait a few minutes and try again.');
  }
  return new Error(error.message || 'We couldnâ€™t sign you in right now. Please try again.');
}

async function signInWithUsername(username: string, password: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke<UsernameAuthResponse>(
    'username-auth',
    { body: { action: 'sign_in', username, password } },
  );
  if (error) throw toUsernameSignInError(error);
  if (!data?.session) {
    throw new Error('Sign-in did not establish a session. Please try again.');
  }

  const { error: sessionError } = await supabase.auth.setSession(data.session);
  if (sessionError) {
    throw new Error('We couldnâ€™t save your session. Please try again.');
  }
}

export const authService: AuthService = {
  async signIn({ identifier, password, rememberMe }) {
    const normalizedIdentifier = identifier.trim();
    if (!normalizedIdentifier) throw new Error('Please enter your email or username.');
    if (!password) throw new Error('Please enter your password.');

    await supabase.auth.signOut();
    setAuthPersistence(rememberMe);

    if (normalizedIdentifier.includes('@')) {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedIdentifier.toLowerCase(),
        password,
      });
      if (error) throw toEmailSignInError(error);
    } else {
      await signInWithUsername(normalizedIdentifier, password);
    }

    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!data.session) throw new Error('Sign-in did not establish a session.');

    const session = await loadBoardPointSession(data.session);
    await syncEmergencyContactFromMetadata();
    setAuthState({ session, hydrated: true, error: null });
    return session;
  },

  async signInWithGoogle() {
    throw new AuthNotConfiguredError('Google sign-in');
  },

  async signUp({
    fullName,
    username,
    email,
    password,
    role = 'renter',
    phone,
    emergencyContactName,
    emergencyContactPhone,
    emergencyContactRelationship,
  }) {
    const normalizedFullName = fullName.trim();
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedFullName) throw new Error('Please enter your full name.');
    if (!/^[a-z0-9._-]{3,30}$/.test(normalizedUsername)) {
      throw new Error('Username must be 3-30 characters using letters, numbers, dots, underscores, or hyphens.');
    }
    if (!normalizedEmail) throw new Error('Please enter your email address.');

    // Ask the database whether the username is free before creating the auth
    // user. If the helper is not deployed yet, continue and let the defensive
    // profile trigger handle collisions.
    const { data: usernameAvailable, error: availabilityError } = await supabase.rpc(
      'username_available',
      { p_username: normalizedUsername },
    );
    if (!availabilityError && usernameAvailable === false) {
      throw new Error('That username is already taken. Please choose another one.');
    }

    const contactName = (emergencyContactName ?? '').trim();
    const contactPhone = (emergencyContactPhone ?? '').trim();
    const contactRelationship = (emergencyContactRelationship ?? '').trim();
    const normalizedPhone = (phone ?? '').trim();

    setAuthPersistence(true);
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          full_name: normalizedFullName,
          username: normalizedUsername,
          role,
          ...(role === 'renter'
            ? {
                phone: normalizedPhone,
                emergency_contact_name: contactName,
                emergency_contact_phone: contactPhone,
                emergency_contact_relationship: contactRelationship,
              }
            : {}),
        },
      },
    });
    if (error) throw error;

    // Never report success unless Supabase actually returned an auth user.
    // A null user here means the account was not created (for example, the
    // confirmation email was rate-limited), so login would fail later.
    if (!data.user) {
      throw new Error(
        'We couldnâ€™t create your account. No account was registered â€” please try again.',
      );
    }

    // When email confirmation is enabled, Supabase returns the user but no
    // session. An empty identities array means the email is already registered
    // (Supabase intentionally obfuscates this response).
    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error(
        'An account with this email already exists. Sign in instead, or reset your password if youâ€™ve forgotten it.',
      );
    }

    if (!data.session) return null;

    const session = await loadBoardPointSession(data.session);
    await syncEmergencyContactFromMetadata();
    if (role === 'renter' && normalizedPhone) {
      const { error: phoneError } = await supabase.from('profiles').update({ phone: normalizedPhone }).eq('id', session.user.id);
      if (phoneError) console.warn('Renter phone was not synced after signup:', phoneError.message);
    }
    setAuthState({ session, hydrated: true, error: null });
    return session;
  },

  async resendConfirmationEmail(email) {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) throw new Error('Please enter your email address.');
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: normalizedEmail,
    });
    if (error) throw toConfirmationResendError(error);
  },

  async resetPassword(identifier) {
    const { error } = await supabase.functions.invoke<UsernameAuthResponse>(
      'username-auth',
      { body: { action: 'request_password_reset', identifier: identifier.trim() } },
    );
    if (error) throw toPasswordResetError(error);
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setAuthState({ session: null, hydrated: true, error: null });
  },

  async updateProfile({ fullName }) {
    if (!fullName) return;
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error('You are signed out. Please sign in again.');

    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim() })
      .eq('id', userData.user.id);
    if (error) throw error;

    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    await syncAuthState(data.session);
  },

  async updateUsername(username) {
    const normalized = username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(normalized)) {
      throw new Error(
        'Username must be 3-30 characters using letters, numbers, dots, underscores, or hyphens.',
      );
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error('You are signed out. Please sign in again.');

    if (authState.session?.user.username === normalized) return;

    const { data: available, error: availabilityError } = await supabase.rpc(
      'username_available',
      { p_username: normalized },
    );
    if (!availabilityError && available === false) {
      throw new Error('That username is already taken. Please choose another one.');
    }

    const { error } = await supabase
      .from('profiles')
      .update({ username: normalized })
      .eq('id', userData.user.id);
    if (error) {
      if (error.code === '23505' || error.code === '23514') {
        throw new Error('That username is already taken. Please choose another one.');
      }
      throw error;
    }

    await refreshAuthSession();
  },

  async changePassword(currentPassword, newPassword) {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    const email = userData.user?.email;
    if (!email) throw new Error('You are signed out. Please sign in again.');

    const { error: verificationError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    });
    if (verificationError) throw new Error('Your current password is incorrect.');

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  },

  async updateEmail(newEmail, currentPassword) {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    const email = userData.user?.email;
    if (!email) throw new Error('You are signed out. Please sign in again.');

    const { error: verificationError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    });
    if (verificationError) throw new Error('Your password is incorrect.');

    const { error } = await supabase.auth.updateUser({ email: newEmail.trim().toLowerCase() });
    if (error) throw error;
  },
};


