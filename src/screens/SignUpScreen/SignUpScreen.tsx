import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AuthForm } from '@/components/auth/AuthForm/AuthForm';
import { BrandHeader } from '@/components/auth/BrandHeader/BrandHeader';
import { WelcomeHeader } from '@/components/auth/WelcomeHeader/WelcomeHeader';
import { LoginInput } from '@/components/auth/LoginInput/LoginInput';
import { PasswordInput } from '@/components/auth/PasswordInput/PasswordInput';
import { ErrorBanner } from '@/components/auth/ErrorBanner/ErrorBanner';
import { LoginButton } from '@/components/auth/LoginButton/LoginButton';
import { SocialDivider } from '@/components/auth/SocialDivider/SocialDivider';
import { GoogleLoginButton } from '@/components/auth/GoogleLoginButton/GoogleLoginButton';
import { SignupPrompt } from '@/components/auth/SignupPrompt/SignupPrompt';
import { useSignUp, type SignUpRole } from '@/hooks/useSignUp';
import { colors } from '@/theme';
import { routes } from '@/routes';
import { styles } from './SignUpScreen.styles';

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ role?: string }>();
  const role: SignUpRole = params.role === 'landlord' ? 'landlord' : 'renter';

  const s = useSignUp(role);
  const handleBackToLogin = () => router.replace(routes.signIn);
  const handleChangeRole = () => { if (router.canGoBack()) router.back(); else router.replace(routes.chooseRole); };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.decorativeCircle} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 16 }]} keyboardShouldPersistTaps="handled" bounces={false}>
          <View style={styles.inner}>
            <BrandHeader />
            <View style={styles.roleBadgeRow}>
              <Pressable onPress={handleChangeRole} accessibilityRole="button" accessibilityLabel={`Signing up as ${role}. Tap to change role.`} style={styles.roleBadge}>
                <Ionicons name={role === 'landlord' ? 'home-outline' : 'briefcase-outline'} size={14} color={colors.primary} />
                <Text style={styles.roleBadgeText}>Signing up as {role === 'landlord' ? 'Landlord' : 'Renter'}</Text>
                <Text style={styles.roleBadgeChange}>Change</Text>
              </Pressable>
            </View>
            <View style={styles.welcome}>
              <WelcomeHeader lines={['Create Your', role === 'landlord' ? 'Landlord Account.' : 'BoardPoint Account.']} subtitle={role === 'landlord' ? 'Set up your landlord account to start managing and listing boarding-houses.' : 'Set up your account to start mapping rental operations in minutes.'} />
            </View>

            <AuthForm onSubmit={() => void s.handleCreateAccount()}>
              <View style={styles.fields}>
                <LoginInput label="Full name" placeholder="Enter your full name" icon="person-outline" value={s.fullName} onChangeText={s.setFullName} onBlur={() => s.markTouched('fullName')} error={s.fullNameError} valid={s.fullNameValid} textContentType="name" autoComplete="name" returnKeyType="next" />
                <LoginInput label="Username" placeholder="Choose a username" icon="at-outline" value={s.username} onChangeText={s.setUsername} onBlur={() => s.markTouched('username')} error={s.usernameError} valid={s.usernameValid} helperText={s.usernameHelper} autoCapitalize="none" autoComplete="username" returnKeyType="next" />
                <LoginInput label="Email address" placeholder="Enter your email address" icon="mail-outline" value={s.email} onChangeText={s.setEmail} onBlur={() => s.markTouched('email')} error={s.emailError} valid={s.emailValid} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" autoCapitalize="none" returnKeyType="next" />

                {role === 'renter' ? (
                  <LoginInput label="Contact number *" placeholder="0917 123 4567" icon="call-outline" value={s.phone} onChangeText={s.setPhone} onBlur={() => s.markTouched('phone')} error={s.phoneError} valid={s.phoneValid} helperText={s.phoneHelper} keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" returnKeyType="next" />
                ) : null}

                <PasswordInput label="Password" placeholder="Create a password" value={s.password} onChangeText={s.setPassword} onBlur={() => s.markTouched('password')} error={s.passwordError} valid={s.passwordValid} helperText={s.passwordHelper} successText={s.passwordSuccess} textContentType="newPassword" autoComplete="new-password" returnKeyType="next" />
                <PasswordInput label="Confirm password" placeholder="Re-enter your password" value={s.confirmPassword} onChangeText={s.setConfirmPassword} onBlur={() => s.markTouched('confirmPassword')} error={s.confirmPasswordError} valid={s.confirmPasswordValid} successText={s.confirmPasswordSuccess} textContentType="newPassword" autoComplete="new-password" returnKeyType={role === 'renter' ? 'next' : 'done'} onSubmitEditing={role === 'renter' ? undefined : () => void s.handleCreateAccount()} />

                {role === 'renter' ? (
                  <>
                    <View style={styles.emergencyHeader}>
                      <Text style={styles.sectionLabel}>Emergency contact</Text>
                      <Text style={styles.sectionHint}>Optional, but recommended. Shared only with your landlord in an emergency.</Text>
                    </View>
                    <LoginInput label="Contact name" placeholder="Full name" icon="people-outline" value={s.emergencyContactName} onChangeText={s.setEmergencyContactName} onBlur={() => s.markTouched('emergencyContactName')} valid={s.emergencyContactNameValid} autoCapitalize="words" returnKeyType="next" />
                    <LoginInput label="Relationship" placeholder="e.g. Mother, Sibling, Friend" icon="heart-outline" value={s.emergencyContactRelationship} onChangeText={s.setEmergencyContactRelationship} autoCapitalize="words" returnKeyType="next" />
                    <LoginInput label="Emergency contact number" placeholder="+63 9XX XXX XXXX" icon="call-outline" value={s.emergencyContactPhone} onChangeText={s.setEmergencyContactPhone} onBlur={() => s.markTouched('emergencyContactPhone')} error={s.emergencyContactPhoneError} valid={s.emergencyContactPhoneValid} keyboardType="phone-pad" returnKeyType="done" onSubmitEditing={() => void s.handleCreateAccount()} />
                  </>
                ) : null}
              </View>

              {s.errorMessage ? <ErrorBanner message={s.errorMessage} /> : null}
              <View style={styles.actions}>
                <LoginButton label="Create Account" accessibilityLabel="Register your BoardPoint account" onPress={() => void s.handleCreateAccount()} loading={s.submitting} disabled={s.googleLoading || s.submitting || s.cooldownRemaining > 0} />
                <SocialDivider />
                <GoogleLoginButton onPress={() => void s.handleGoogleSignUp()} loading={s.googleLoading} disabled={s.submitting || s.cooldownRemaining > 0} />
              </View>
            </AuthForm>
            <View style={styles.spacer} />
            <SignupPrompt prompt="Already have an account?" actionLabel="Log in" onAction={handleBackToLogin} disabled={s.submitting || s.googleLoading} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
