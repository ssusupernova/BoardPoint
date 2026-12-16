import { AuthForm } from "@/components/auth/AuthForm/AuthForm";
import { BrandHeader } from "@/components/auth/BrandHeader/BrandHeader";
import { ErrorBanner } from "@/components/auth/ErrorBanner/ErrorBanner";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton/GoogleLoginButton";
import { LoginButton } from "@/components/auth/LoginButton/LoginButton";
import { LoginInput } from "@/components/auth/LoginInput/LoginInput";
import { PasswordInput } from "@/components/auth/PasswordInput/PasswordInput";
import { SignupPrompt } from "@/components/auth/SignupPrompt/SignupPrompt";
import { SocialDivider } from "@/components/auth/SocialDivider/SocialDivider";
import { WelcomeHeader } from "@/components/auth/WelcomeHeader/WelcomeHeader";
import { GlassBackground } from "@/components/glass";
import { SelectField } from "@/components/renter/SelectField/SelectField";
import { EMERGENCY_RELATIONSHIP_SELECT_OPTIONS } from "@/data/relationships";
import { useSignUp, type SignUpRole } from "@/hooks/useSignUp";
import { routes } from "@/routes";
import { colors } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "./SignUpScreen.styles";

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ role?: string }>();
  const role: SignUpRole = params.role === "landlord" ? "landlord" : "renter";

  const {
    fullName,
    setFullName,
    username,
    setUsername,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    phone,
    setPhone,
    emergencyContactName,
    setEmergencyContactName,
    emergencyContactPhone,
    setEmergencyContactPhone,
    emergencyRelSelected,
    setEmergencyRelSelected,
    emergencyRelCustom,
    setEmergencyRelCustom,
    submitting,
    googleLoading,
    cooldownRemaining,
    errorMessage,
    handleCreateAccount,
    handleGoogleSignUp,
    markTouched,
    fullNameError,
    fullNameValid,
    usernameError,
    usernameValid,
    usernameHelper,
    emailError,
    emailValid,
    phoneError,
    phoneValid,
    phoneHelper,
    passwordError,
    passwordValid,
    passwordHelper,
    passwordSuccess,
    confirmPasswordError,
    confirmPasswordSuccess,
    confirmPasswordValid,
    emergencyContactNameValid,
    emergencyContactPhoneError,
    emergencyContactPhoneValid,
  } = useSignUp(role);

  const handleBackToLogin = () => {
    router.replace(routes.signIn);
  };

  const handleChangeRole = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(routes.chooseRole);
    }
  };

  return (
    <GlassBackground style={styles.root}>
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View style={styles.inner}>
            <BrandHeader />

            <View style={styles.roleBadgeRow}>
              <Pressable
                onPress={handleChangeRole}
                accessibilityRole="button"
                accessibilityLabel={`Signing up as ${role}. Tap to change role.`}
                style={styles.roleBadge}
              >
                <Ionicons
                  name={
                    role === "landlord" ? "home-outline" : "briefcase-outline"
                  }
                  size={14}
                  color={colors.primary}
                />
                <Text style={styles.roleBadgeText}>
                  Signing up as {role === "landlord" ? "Landlord" : "Renter"}
                </Text>
                <Text style={styles.roleBadgeChange}>Change</Text>
              </Pressable>
            </View>

            <View style={styles.welcome}>
              <WelcomeHeader
                lines={[
                  "Create Your",
                  role === "landlord"
                    ? "Landlord Account."
                    : "BoardPoint Account.",
                ]}
                subtitle={
                  role === "landlord"
                    ? "Set up your landlord account to start managing and listing boarding-houses."
                    : "Set up your account to start mapping rental operations in minutes."
                }
              />
            </View>

            <AuthForm onSubmit={() => void handleCreateAccount()}>
              <View style={styles.fields}>
                <LoginInput
                  label="Full name"
                  placeholder="Enter your full name"
                  icon="person-outline"
                  value={fullName}
                  onChangeText={setFullName}
                  onBlur={() => markTouched("fullName")}
                  error={fullNameError}
                  valid={fullNameValid}
                  textContentType="name"
                  autoComplete="name"
                  returnKeyType="next"
                />

                <LoginInput
                  label="Username"
                  placeholder="Choose a username"
                  icon="at-outline"
                  value={username}
                  onChangeText={setUsername}
                  onBlur={() => markTouched("username")}
                  error={usernameError}
                  valid={usernameValid}
                  helperText={usernameHelper}
                  autoCapitalize="none"
                  autoComplete="username"
                  returnKeyType="next"
                />

                <LoginInput
                  label="Email address"
                  placeholder="Enter your email address"
                  icon="mail-outline"
                  value={email}
                  onChangeText={setEmail}
                  onBlur={() => markTouched("email")}
                  error={emailError}
                  valid={emailValid}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  autoComplete="email"
                  autoCapitalize="none"
                  returnKeyType="next"
                />

                <LoginInput
                  label="Contact number"
                  placeholder="09XXXXXXXXX"
                  icon="call-outline"
                  value={phone}
                  onChangeText={setPhone}
                  onBlur={() => markTouched("phone")}
                  error={phoneError}
                  valid={phoneValid}
                  helperText={phoneHelper}
                  keyboardType="phone-pad"
                  maxLength={11}
                  returnKeyType="next"
                />

                <PasswordInput
                  label="Password"
                  placeholder="Create a password"
                  value={password}
                  onChangeText={setPassword}
                  onBlur={() => markTouched("password")}
                  error={passwordError}
                  valid={passwordValid}
                  helperText={passwordHelper}
                  successText={passwordSuccess}
                  textContentType="newPassword"
                  autoComplete="new-password"
                  returnKeyType="next"
                />

                <PasswordInput
                  label="Confirm password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onBlur={() => markTouched("confirmPassword")}
                  error={confirmPasswordError}
                  valid={confirmPasswordValid}
                  successText={confirmPasswordSuccess}
                  textContentType="newPassword"
                  autoComplete="new-password"
                  returnKeyType="done"
                  onSubmitEditing={() => void handleCreateAccount()}
                />

                {role === "renter" ? (
                  <>
                    <View style={styles.emergencyHeader}>
                      <Text style={styles.sectionLabel}>Emergency contact</Text>
                      <Text style={styles.sectionHint}>
                        Optional, but recommended. Shared only with your
                        landlord in an emergency.
                      </Text>
                    </View>

                    <LoginInput
                      label="Contact name"
                      placeholder="Full name"
                      icon="people-outline"
                      value={emergencyContactName}
                      onChangeText={setEmergencyContactName}
                      onBlur={() => markTouched("emergencyContactName")}
                      valid={emergencyContactNameValid}
                      autoCapitalize="words"
                      returnKeyType="next"
                    />

                    <SelectField
                      label="Relationship"
                      value={emergencyRelSelected}
                      options={EMERGENCY_RELATIONSHIP_SELECT_OPTIONS}
                      placeholder="Select relationship"
                      onSelect={(value) => {
                        setEmergencyRelSelected(value);
                        if (value !== "Other") setEmergencyRelCustom("");
                      }}
                    />

                    {emergencyRelSelected === "Other" ? (
                      <LoginInput
                        label="Specify relationship"
                        placeholder="Specify relationship"
                        icon="heart-outline"
                        value={emergencyRelCustom}
                        onChangeText={setEmergencyRelCustom}
                        autoCapitalize="words"
                        returnKeyType="next"
                      />
                    ) : null}

                    <LoginInput
                      label="Contact number"
                      placeholder="09XXXXXXXXX"
                      icon="call-outline"
                      value={emergencyContactPhone}
                      onChangeText={setEmergencyContactPhone}
                      onBlur={() => markTouched("emergencyContactPhone")}
                      error={emergencyContactPhoneError}
                      valid={emergencyContactPhoneValid}
                      keyboardType="phone-pad"
                      maxLength={11}
                      returnKeyType="done"
                    />
                  </>
                ) : null}
              </View>

              {errorMessage ? <ErrorBanner message={errorMessage} /> : null}

              <View style={styles.actions}>
                <LoginButton
                  label="Create Account"
                  accessibilityLabel="Register your BoardPoint account"
                  onPress={() => void handleCreateAccount()}
                  loading={submitting}
                  disabled={
                    googleLoading || submitting || cooldownRemaining > 0
                  }
                />
                <SocialDivider />
                <GoogleLoginButton
                  onPress={() => void handleGoogleSignUp()}
                  loading={googleLoading}
                  disabled={submitting || cooldownRemaining > 0}
                />
              </View>
            </AuthForm>

            <View style={styles.spacer} />

            <SignupPrompt
              prompt="Already have an account?"
              actionLabel="Log in"
              onAction={handleBackToLogin}
              disabled={submitting || googleLoading}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </GlassBackground>
  );
}
