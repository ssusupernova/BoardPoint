import { useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '@/components/glass';
import { AuthForm } from '@/components/auth/AuthForm/AuthForm';
import { BrandHeader } from '@/components/auth/BrandHeader/BrandHeader';
import { ErrorBanner } from '@/components/auth/ErrorBanner/ErrorBanner';
import { LoginButton } from '@/components/auth/LoginButton/LoginButton';
import { LoginInput } from '@/components/auth/LoginInput/LoginInput';
import { WelcomeHeader } from '@/components/auth/WelcomeHeader/WelcomeHeader';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { authService, useAuthSession } from '@/services/auth';
import { resolvePostAuthRoute } from '@/services/authNavigation';
import { toErrorMessage } from '@/utils/errors';
import { styles } from './CompleteProfileScreen.styles';

const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;
const USERNAME_MIN = 3;
const USERNAME_MAX = 30;
const USERNAME_HELPER =
  '3–30 characters. Letters, numbers, dots, underscores, and hyphens.';
const EMERGENCY_HELPER =
  'Shared only with your landlord or support in case of urgent tenancy matters.';

function getUsernameError(value: string): string | null {
  if (!value) return 'Please choose a username.';
  if (/\s/.test(value)) return 'Usernames can’t contain spaces.';
  if (value.length < USERNAME_MIN) {
    return 'That username is too short — use at least 3 characters.';
  }
  if (value.length > USERNAME_MAX) {
    return 'That username is too long — use 30 characters or fewer.';
  }
  if (!USERNAME_PATTERN.test(value)) {
    return 'Use only letters, numbers, dots, underscores, and hyphens.';
  }
  return null;
}

export default function CompleteProfileScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useAuthSession();

  const [username, setUsername] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [touched, setTouched] = useState({ username: false, emergencyContact: false });
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const usernameProblem = getUsernameError(username);
  const usernameValid = usernameProblem === null;
  const showUsernameError =
    usernameProblem !== null && (username.length > 0 || touched.username);

  const emergencyProblem = emergencyContact.trim()
    ? null
    : 'Please add an emergency contact name and phone number.';
  const emergencyValid = emergencyProblem === null;
  const showEmergencyError = touched.emergencyContact && emergencyProblem !== null;

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current || signingOut) return;

    if (usernameProblem || emergencyProblem) {
      setTouched({ username: true, emergencyContact: true });
      setErrorMessage(null);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const updatedSession = await authService.completeRenterProfile({
        username,
        emergencyContact,
      });
      router.replace(await resolvePostAuthRoute(updatedSession));
    } catch (err) {
      setErrorMessage(toErrorMessage(err));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [emergencyContact, emergencyProblem, signingOut, username, usernameProblem]);

  const handleSignOut = useCallback(async () => {
    if (submittingRef.current || signingOut) return;
    setSigningOut(true);
    setErrorMessage(null);
    try {
      await authService.signOut();
    } catch (err) {
      setErrorMessage(toErrorMessage(err));
    } finally {
      setSigningOut(false);
    }
  }, [signingOut]);

  if (!session) return null;

  const firstName = session.user.fullName.split(' ')[0] || 'there';

  return (
    <GlassBackground style={styles.root}>
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View style={styles.inner}>
            <BrandHeader />

            <View style={styles.welcome}>
              <WelcomeHeader
                lines={['Finish Your', 'Renter Profile.']}
                subtitle={`Welcome, ${firstName}! Choose a username and add an emergency contact to get started.`}
              />
            </View>

            <View style={styles.accountCard}>
              <ProfileAvatar
                name={session.user.fullName}
                avatarUrl={session.user.avatarUrl}
                size={42}
              />
              <View style={styles.accountMeta}>
                <Text style={styles.accountName} numberOfLines={1}>
                  {session.user.fullName}
                </Text>
                <Text style={styles.accountEmail} numberOfLines={1}>
                  {session.user.email}
                </Text>
              </View>
            </View>

            <AuthForm onSubmit={() => void handleSubmit()}>
              <View style={styles.fields}>
                <LoginInput
                  label="Username"
                  placeholder="Choose a username"
                  icon="at-outline"
                  value={username}
                  onChangeText={setUsername}
                  onBlur={() =>
                    setTouched((prev) => (prev.username ? prev : { ...prev, username: true }))
                  }
                  error={showUsernameError ? usernameProblem : undefined}
                  valid={usernameValid}
                  helperText={USERNAME_HELPER}
                  autoCapitalize="none"
                  autoComplete="username"
                  returnKeyType="next"
                />

                <LoginInput
                  label="Emergency contact"
                  placeholder="Name · phone number"
                  icon="call-outline"
                  value={emergencyContact}
                  onChangeText={setEmergencyContact}
                  onBlur={() =>
                    setTouched((prev) =>
                      prev.emergencyContact ? prev : { ...prev, emergencyContact: true },
                    )
                  }
                  error={showEmergencyError ? emergencyProblem : undefined}
                  valid={emergencyValid}
                  helperText={EMERGENCY_HELPER}
                  autoCapitalize="words"
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSubmit()}
                />
              </View>

              {errorMessage ? <ErrorBanner message={errorMessage} /> : null}

              <View style={styles.actions}>
                <LoginButton
                  label="Save & Continue"
                  accessibilityLabel="Save your username and emergency contact"
                  onPress={() => void handleSubmit()}
                  loading={submitting}
                  disabled={submitting || signingOut}
                />
              </View>
            </AuthForm>

            <View style={styles.spacer} />

            <Pressable
              onPress={() => void handleSignOut()}
              disabled={submitting || signingOut}
              accessibilityRole="button"
              accessibilityLabel="Sign out and use another account"
              style={[styles.signOutButton, (submitting || signingOut) && styles.signOutDisabled]}
            >
              <Text style={styles.signOutText}>
                {signingOut ? 'Signing out…' : 'Use another account'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </GlassBackground>
  );
}
