import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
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
    /** Optional Google profile picture for display only; never stored. */
    avatarUrl: string | null;
  };
}

export interface SignUpCredentials {
  fullName: string;
  username: string;
  email: string;
  password: string;
  role?: 'renter' | 'landlord';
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
  /** Returns null when the user cancels or the web page is redirecting. */
  signInWithGoogle(): Promise<AuthSession | null>;
  completeRenterProfile(input: {
    username: string;
    emergencyContact: string;
  }): Promise<AuthSession>;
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
      'We couldnÃ¢â‚¬â„¢t load your BoardPoint profile right now. Please try again in a moment.',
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
      'We couldnÃ¢â‚¬â„¢t find a BoardPoint profile for this account. Please contact BoardPoint support so we can restore it.',
    );
  }
}

function readMetadataString(
  metadata: Record<string, unknown> | null | undefined,
  key: string,
): string | null {
  const value = metadata?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readAvatarUrl(session: SupabaseSession): string | null {
  const metadata = session.user.user_metadata as Record<string, unknown> | undefined;
  return readMetadataString(metadata, 'avatar_url') ?? readMetadataString(metadata, 'picture');
}

async function toBoardPointSession(session: SupabaseSession): Promise<AuthSession> {
  let data = await fetchProfileRow(session.user.id);

  if (!data) {
    await ensureProfileExists();
    data = await fetchProfileRow(session.user.id);
  }

  if (!data) {
    throw new Error(
      'We couldnÃ¢â‚¬â„¢t find a BoardPoint profile for this account. Please contact BoardPoint support so we can restore it.',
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
      avatarUrl: readAvatarUrl(session),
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
      'We couldnÃ¢â‚¬â„¢t reach the username sign-in service. Check your connection, or sign in with your email instead.',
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
      'We couldnÃ¢â‚¬â„¢t reach the sign-in service. Check your connection and try again.',
    );
  }
  return new Error('We couldnÃ¢â‚¬â„¢t sign you in right now. Please try again.');
}

function toPasswordResetError(error: unknown): Error {
  if (error instanceof FunctionsFetchError) {
    return new Error(
      'We couldnÃ¢â‚¬â„¢t reach the password recovery service. Check your connection and try again.',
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
  return new Error('We couldnÃ¢â‚¬â„¢t send the password reset email right now. Please try again.');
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
      'We couldnÃ¢â‚¬â„¢t find an unconfirmed account for that email. Double-check the address, sign in, or create an account.',
    );
  }
  return new Error(
    error.message || 'We couldnÃ¢â‚¬â„¢t resend the confirmation email right now. Please try again.',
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
  return new Error(error.message || 'We couldnÃ¢â‚¬â„¢t sign you in right now. Please try again.');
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
    throw new Error('We couldnÃ¢â‚¬â„¢t save your session. Please try again.');
  }
}

const OAUTH_CALLBACK_PATH = 'auth/callback';

type AuthLikeError = { message?: string; status?: number; code?: string };

function getWebOAuthRedirectTo(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/${OAUTH_CALLBACK_PATH}`;
  }
  return `http://localhost:8081/${OAUTH_CALLBACK_PATH}`;
}

function parseOAuthCallbackParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const queryIndex = url.indexOf('?');
  const hashIndex = url.indexOf('#');
  const query =
    queryIndex >= 0
      ? url.slice(queryIndex + 1, hashIndex > queryIndex ? hashIndex : undefined)
      : '';
  const hash = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';

  for (const part of [query, hash]) {
    if (!part) continue;
    new URLSearchParams(part).forEach((value, key) => {
      params[key] = value;
    });
  }
  return params;
}

function toGoogleStartError(error: AuthLikeError): Error {
  const message = error.message?.toLowerCase() ?? '';
  const code = error.code?.toLowerCase() ?? '';
  if (
    code === 'provider_disabled' ||
    message.includes('provider is not enabled') ||
    message.includes('unsupported provider')
  ) {
    return new Error(
      'Google sign-in isnÃ¢â‚¬â„¢t enabled for BoardPoint yet. Please sign in with your email or username.',
    );
  }
  if (
    message.includes('redirect') &&
    (message.includes('invalid') ||
      message.includes('not allowed') ||
      message.includes('mismatch') ||
      message.includes('whitelist'))
  ) {
    return new Error(
      'Google sign-in is temporarily unavailable because of a redirect configuration issue. Please use email or username to sign in.',
    );
  }
  if (error.status === 429 || message.includes('rate limit') || message.includes('too many')) {
    return new Error('Too many sign-in attempts. Please wait a few minutes and try again.');
  }
  if (message.includes('network') || message.includes('fetch')) {
    return new Error('We couldnÃ¢â‚¬â„¢t reach Google sign-in. Check your connection and try again.');
  }
  return new Error('We couldnÃ¢â‚¬â„¢t continue with Google. Please try again or use email/username.');
}

function toGoogleExchangeError(error: AuthLikeError): Error {
  const message = error.message?.toLowerCase() ?? '';
  const code = error.code?.toLowerCase() ?? '';
  if (
    code === 'flow_state_expired' ||
    code === 'flow_state_not_found' ||
    message.includes('verifier') ||
    message.includes('expired') ||
    (message.includes('invalid') && message.includes('code'))
  ) {
    return new Error('Your Google sign-in link expired. Please start again.');
  }
  if (message.includes('identity') || message.includes('already') || message.includes('exists')) {
    return new Error(
      'This Google account couldnÃ¢â‚¬â„¢t be linked to an existing BoardPoint account. Sign in with your email and password instead.',
    );
  }
  if (message.includes('network') || message.includes('fetch')) {
    return new Error('We couldnÃ¢â‚¬â„¢t reach Google sign-in. Check your connection and try again.');
  }
  return new Error('We couldnÃ¢â‚¬â„¢t complete Google sign-in. Please try again.');
}

let googleSignInInFlight: Promise<AuthSession | null> | null = null;

async function performGoogleSignIn(): Promise<AuthSession | null> {
  // Always start from a clean auth state so an old/suspended session cannot be
  // mistaken for the account the user just picked in Google.
  await supabase.auth.signOut().catch(() => undefined);
  setAuthPersistence(true);

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getWebOAuthRedirectTo(),
        scopes: 'email profile',
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) throw toGoogleStartError(error);
    // The browser navigates away; the session is established on return.
    return null;
  }

  const redirectTo = Linking.createURL(OAUTH_CALLBACK_PATH);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      scopes: 'email profile',
      skipBrowserRedirect: true,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw toGoogleStartError(error);
  if (!data?.url) {
    throw new Error('We couldnÃ¢â‚¬â„¢t start Google sign-in. Please try again.');
  }

  let result: Awaited<ReturnType<typeof WebBrowser.openAuthSessionAsync>>;
  try {
    result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  } catch {
    throw new Error('We couldnÃ¢â‚¬â„¢t open the Google sign-in window. Please try again.');
  }
  if (result.type !== 'success') return null;

  const params = parseOAuthCallbackParams(result.url);
  if (params.error) {
    if (params.error === 'access_denied') return null;
    throw new Error('Google sign-in was interrupted. Please try again.');
  }

  if (params.code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(params.code);
    if (exchangeError) throw toGoogleExchangeError(exchangeError);
  } else if (params.access_token && params.refresh_token) {
    // Fallback for projects where PKCE is unavailable on the device.
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (sessionError) throw toGoogleExchangeError(sessionError);
  } else {
    throw new Error('Google sign-in did not return a session. Please try again.');
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) {
    throw new Error('Google sign-in did not establish a session. Please try again.');
  }

  const session = await loadBoardPointSession(sessionData.session);
  setAuthState({ session, hydrated: true, error: null });
  return session;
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
    if (!googleSignInInFlight) {
      googleSignInInFlight = performGoogleSignIn().finally(() => {
        googleSignInInFlight = null;
      });
    }
    return googleSignInInFlight;
  },

  async completeRenterProfile({ username, emergencyContact }) {
    const normalizedUsername = username.trim().toLowerCase();
    const trimmedContact = emergencyContact.trim();
    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      throw new Error(
        'Username must be 3-30 characters using letters, numbers, dots, underscores, or hyphens.',
      );
    }
    if (!trimmedContact) {
      throw new Error('Please add an emergency contact name and phone number.');
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error('You are signed out. Please sign in again.');

    // Pre-check gives a clear message before the unique index is hit.
    const { data: usernameAvailable, error: availabilityError } = await supabase.rpc(
      'username_available',
      { p_username: normalizedUsername },
    );
    if (!availabilityError && usernameAvailable === false) {
      throw new Error('That username is already taken. Please choose another one.');
    }

    // Only the user-writable columns are touched; role and status stay under
    // database control so a Google account cannot elevate itself.
    const { error } = await supabase
      .from('profiles')
      .update({ username: normalizedUsername, emergency_contact: trimmedContact })
      .eq('id', userData.user.id);
    if (error) {
      if (error.code === '23505') {
        throw new Error('That username is already taken. Please choose another one.');
      }
      if (error.code === '23514' || error.code === '22P02') {
        throw new Error('That username isnÃ¢â‚¬â„¢t available. Please choose a different one.');
      }
      console.error('Unable to finish the BoardPoint profile:', error);
      throw new Error('We couldnÃ¢â‚¬â„¢t save your profile. Please try again.');
    }

    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!data.session) throw new Error('Your session expired. Please sign in again.');

    const session = await loadBoardPointSession(data.session);
    setAuthState({ session, hydrated: true, error: null });
    return session;
  },

  async signUp({
    fullName,
    username,
    email,
    password,
    role = 'renter',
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
        'We couldnÃ¢â‚¬â„¢t create your account. No account was registered Ã¢â‚¬â€ please try again.',
      );
    }

    // When email confirmation is enabled, Supabase returns the user but no
    // session. An empty identities array means the email is already registered
    // (Supabase intentionally obfuscates this response).
    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error(
        'An account with this email already exists. Sign in instead, or reset your password if youÃ¢â‚¬â„¢ve forgotten it.',
      );
    }

    if (!data.session) return null;

    const session = await loadBoardPointSession(data.session);
    await syncEmergencyContactFromMetadata();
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
