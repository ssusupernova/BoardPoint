import { resolveRelationshipValue } from "@/data/relationships";
import { dashboardForRole, routes } from "@/routes";
import { authService } from "@/services/auth";
import { resolvePostAuthRoute } from "@/services/authNavigation";
import { toErrorMessage } from "@/utils/errors";
import {
  PH_PHONE_ERROR,
  PH_PHONE_PATTERN,
  normalizePhPhoneForStorage,
  sanitizePhPhoneInput,
} from "@/utils/phone";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;
const USERNAME_MIN = 3;
const USERNAME_MAX = 30;
const PASSWORD_MIN = 8;
const RATE_LIMIT_COOLDOWN_SECONDS = 60;

const USERNAME_HELPER =
  "3-30 characters. Letters, numbers, dots, underscores, and hyphens.";
const PASSWORD_HELPER = `Use at least ${PASSWORD_MIN} characters.`;
const PHONE_HELPER = "11-digit Philippine mobile number starting with 09.";

export type SignUpRole = "renter" | "landlord";
export type SignUpField =
  | "fullName"
  | "username"
  | "email"
  | "password"
  | "confirmPassword"
  | "phone"
  | "emergencyContactName"
  | "emergencyContactPhone";

const INITIAL_TOUCHED: Record<SignUpField, boolean> = {
  fullName: false,
  username: false,
  email: false,
  password: false,
  confirmPassword: false,
  phone: false,
  emergencyContactName: false,
  emergencyContactPhone: false,
};

function getAuthErrorCode(err: unknown): string | null {
  if (typeof err !== "object" || err === null || !("code" in err)) return null;
  const code = (err as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}
function getAuthErrorStatus(err: unknown): number | null {
  if (typeof err !== "object" || err === null || !("status" in err))
    return null;
  const status = (err as { status?: unknown }).status;
  return typeof status === "number" ? status : null;
}
function isSignUpRateLimitError(err: unknown): boolean {
  const code = getAuthErrorCode(err);
  const status = getAuthErrorStatus(err);
  const lower = toErrorMessage(err).toLowerCase();
  return (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    status === 429 ||
    lower.includes("email rate limit exceeded") ||
    lower.includes("rate limit") ||
    lower.includes("only request this after")
  );
}
function isValidLocalPhPhone(value: string): boolean {
  return PH_PHONE_PATTERN.test(value.trim());
}
function toFriendlySignUpError(err: unknown): string {
  const code = getAuthErrorCode(err);
  const message = toErrorMessage(err);
  const lower = message.toLowerCase();
  if (isSignUpRateLimitError(err))
    return "Too many confirmation emails were sent recently, so your account wasn't created. Please wait a few minutes and try again. If you already received a confirmation email, confirm it and sign in instead.";
  if (code === "signup_disabled" || lower.includes("signups not allowed"))
    return "New account registration is currently unavailable. Please try again later.";
  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    lower.includes("already registered") ||
    lower.includes("already exists")
  )
    return "An account with this email already exists. Try logging in instead.";
  if (code === "weak_password" || lower.includes("password should be"))
    return "That password isn't strong enough. Use at least 8 characters.";
  if (
    code === "email_address_invalid" ||
    lower.includes("invalid email") ||
    lower.includes("email address")
  )
    return "That email address doesn't look right. Please check it and try again.";
  if (
    lower.includes("username") &&
    (lower.includes("duplicate") ||
      lower.includes("unique") ||
      lower.includes("taken") ||
      lower.includes("database error saving new user"))
  )
    return "That username is already taken. Please try another one.";
  if (lower.includes("network") || lower.includes("fetch"))
    return "We couldn't reach the server. Check your connection and try again.";
  return message;
}
function getUsernameError(value: string): string | null {
  if (!value) return "Please choose a username.";
  if (/\s/.test(value)) return "Usernames can't contain spaces.";
  if (value.length < USERNAME_MIN)
    return "That username is too short — use at least 3 characters.";
  if (value.length > USERNAME_MAX)
    return "That username is too long — use 30 characters or fewer.";
  if (!USERNAME_PATTERN.test(value))
    return "Use only letters, numbers, dots, underscores, and hyphens.";
  return null;
}

export function useSignUp(role: SignUpRole) {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhoneState] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhoneState] = useState("");
  const [emergencyRelSelected, setEmergencyRelSelected] = useState("");
  const [emergencyRelCustom, setEmergencyRelCustom] = useState("");
  const emergencyContactRelationship = resolveRelationshipValue(
    emergencyRelSelected,
    emergencyRelCustom,
  );

  const setPhone = useCallback((value: string) => {
    setPhoneState(previous => sanitizePhPhoneInput(value, previous));
  }, []);

  const setEmergencyContactPhone = useCallback((value: string) => {
    setEmergencyContactPhoneState(previous => sanitizePhPhoneInput(value, previous));
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [touched, setTouched] = useState(INITIAL_TOUCHED);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(
    null,
  );
  const submittingRef = useRef(false);
  const googleSubmittingRef = useRef(false);

  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const timer = setTimeout(
      () => setCooldownRemaining((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [cooldownRemaining]);

  const markTouched = useCallback((field: SignUpField) => {
    setTouched((previous) =>
      previous[field] ? previous : { ...previous, [field]: true },
    );
  }, []);
  const markAllTouched = useCallback(() => {
    setTouched({
      fullName: true,
      username: true,
      email: true,
      password: true,
      confirmPassword: true,
      phone: true,
      emergencyContactName: true,
      emergencyContactPhone: true,
    });
  }, []);

  const usernameProblem = getUsernameError(username);
  const usernameValid = usernameProblem === null;
  const showUsernameError =
    usernameProblem !== null && (username.length > 0 || touched.username);
  const fullNameProblem = fullName.trim()
    ? null
    : "Please enter your full name.";
  const fullNameValid = fullNameProblem === null;
  const showFullNameError = touched.fullName && fullNameProblem !== null;
  const trimmedEmail = email.trim();
  const emailProblem = !trimmedEmail
    ? "Please enter your email address."
    : EMAIL_PATTERN.test(trimmedEmail)
      ? null
      : "Please enter a valid email address.";
  const emailValid = emailProblem === null;
  const showEmailError = touched.email && emailProblem !== null;
  const passwordProblem = !password
    ? "Please create a password."
    : password.length < PASSWORD_MIN
      ? `Use at least ${PASSWORD_MIN} characters for your password.`
      : null;
  const passwordValid = passwordProblem === null;
  const showPasswordError = touched.password && passwordProblem !== null;
  const confirmProblem = !confirmPassword
    ? "Please re-enter your password."
    : confirmPassword !== password
      ? "Those passwords don't match yet."
      : null;
  const confirmPasswordValid =
    confirmPassword.length > 0 && confirmPassword === password && passwordValid;
  const showConfirmError =
    (confirmPassword.length > 0 || touched.confirmPassword) &&
    confirmProblem !== null;

  const trimmedPhone = phone.trim();
  const phoneProblem = !trimmedPhone
    ? "Please enter your contact number."
    : isValidLocalPhPhone(trimmedPhone)
      ? null
      : PH_PHONE_ERROR;
  const phoneValid = phoneProblem === null;
  const showPhoneError = touched.phone && phoneProblem !== null;

  const trimmedEmergencyPhone = emergencyContactPhone.trim();
  const emergencyPhoneProblem =
    trimmedEmergencyPhone && !isValidLocalPhPhone(trimmedEmergencyPhone)
      ? PH_PHONE_ERROR
      : null;
  const emergencyPhoneValid = trimmedEmergencyPhone
    ? emergencyPhoneProblem === null
    : false;
  const showEmergencyPhoneError =
    touched.emergencyContactPhone && emergencyPhoneProblem !== null;
  const emergencyContactNameValid = emergencyContactName.trim().length > 0;

  const validate = useCallback((): string | null => {
    if (!fullName.trim()) return "Please enter your full name.";
    const usernameProblemValue = getUsernameError(username);
    if (usernameProblemValue) return usernameProblemValue;
    const normalizedEmail = email.trim();
    if (!normalizedEmail) return "Please enter your email address.";
    if (!EMAIL_PATTERN.test(normalizedEmail))
      return "Please enter a valid email address.";
    if (!phone.trim()) return "Please enter your contact number.";
    if (!isValidLocalPhPhone(phone)) return PH_PHONE_ERROR;
    if (!password) return "Please create a password.";
    if (password.length < PASSWORD_MIN)
      return `Use at least ${PASSWORD_MIN} characters for your password.`;
    if (!confirmPassword) return "Please re-enter your password.";
    if (password !== confirmPassword) return "Those passwords don't match.";
    if (
      role === "renter" &&
      emergencyRelSelected === "Other" &&
      !emergencyRelCustom.trim()
    ) {
      return "Please specify the emergency contact relationship.";
    }
    const emergencyPhone = emergencyContactPhone.trim();
    if (emergencyPhone && !isValidLocalPhPhone(emergencyPhone))
      return PH_PHONE_ERROR;
    if (emergencyPhone && !emergencyContactName.trim())
      return "Add the emergency contact's name along with their number.";
    return null;
  }, [
    fullName,
    username,
    email,
    phone,
    password,
    confirmPassword,
    emergencyContactName,
    emergencyContactPhone,
    emergencyRelSelected,
    emergencyRelCustom,
    role,
  ]);

  const sendConfirmationEmail = useCallback(async (targetInput: string) => {
    const target = targetInput.trim().toLowerCase();
    if (!target) {
      setErrorMessage(
        "Enter your email address above, then resend the confirmation email.",
      );
      return;
    }
    setErrorMessage(null);
    try {
      await authService.resendConfirmationEmail(target);
      Alert.alert(
        "Confirmation email sent",
        `We sent a new confirmation link to ${target}. Open it, then sign in.`,
      );
    } catch (err) {
      setErrorMessage(toErrorMessage(err));
    }
  }, []);

  const handleResendConfirmation = useCallback(() => {
    void sendConfirmationEmail(confirmationEmail ?? email);
  }, [confirmationEmail, email, sendConfirmationEmail]);

  const handleCreateAccount = useCallback(async () => {
    if (submittingRef.current || googleLoading || cooldownRemaining > 0) return;
    const problem = validate();
    if (problem) {
      markAllTouched();
      setErrorMessage(problem);
      return;
    }
    submittingRef.current = true;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const session = await authService.signUp({
        fullName: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
        role,
        phone: normalizePhPhoneForStorage(phone),
        emergencyContactName:
          role === "renter" ? emergencyContactName.trim() : undefined,
        emergencyContactPhone:
          role === "renter" && emergencyContactPhone.trim()
            ? normalizePhPhoneForStorage(emergencyContactPhone)
            : undefined,
        emergencyContactRelationship:
          role === "renter" ? emergencyContactRelationship.trim() : undefined,
      });
      if (!session) {
        const pendingEmail = email.trim().toLowerCase();
        setConfirmationEmail(pendingEmail);
        if (role === "landlord")
          router.replace(routes.landlordVerificationStart);
        Alert.alert(
          "Confirm your email",
          `Your account for ${pendingEmail} is pending email confirmation. You must open the confirmation link before you can sign in.\n\nDidn't receive it? Tap "Resend email".`,
          [
            {
              text: "Resend email",
              onPress: () => {
                void sendConfirmationEmail(pendingEmail);
              },
            },
            { text: "OK", style: "cancel" },
          ],
        );
        return;
      }
      const firstName = session.user.fullName.split(" ")[0];
      if (session.user.role === "landlord") {
        router.replace(routes.landlordVerification);
        Alert.alert(
          "Account created",
          `Welcome to BoardPoint, ${firstName}! Submit your details so our team can review your landlord account.`,
        );
      } else {
        router.replace(dashboardForRole("renter"));
        Alert.alert(
          "Account created",
          `Welcome to BoardPoint, ${firstName}! Your account is ready.`,
        );
      }
    } catch (err) {
      if (isSignUpRateLimitError(err))
        setCooldownRemaining(RATE_LIMIT_COOLDOWN_SECONDS);
      setErrorMessage(toFriendlySignUpError(err));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [
    validate,
    fullName,
    username,
    email,
    phone,
    password,
    role,
    emergencyContactName,
    emergencyContactPhone,
    emergencyContactRelationship,
    markAllTouched,
    googleLoading,
    cooldownRemaining,
    sendConfirmationEmail,
  ]);

  const handleGoogleSignUp = useCallback(async () => {
    if (
      submittingRef.current ||
      googleSubmittingRef.current ||
      cooldownRemaining > 0
    ) {
      return;
    }

    googleSubmittingRef.current = true;
    setErrorMessage(null);
    setGoogleLoading(true);

    try {
      const session = await authService.signInWithGoogle();
      if (!session) return;

      router.replace(await resolvePostAuthRoute(session));
    } catch (err) {
      setErrorMessage(toErrorMessage(err));
    } finally {
      googleSubmittingRef.current = false;
      setGoogleLoading(false);
    }
  }, [cooldownRemaining]);

  return {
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
    emergencyContactRelationship,
    emergencyRelSelected,
    setEmergencyRelSelected,
    emergencyRelCustom,
    setEmergencyRelCustom,
    submitting,
    googleLoading,
    cooldownRemaining,
    confirmationEmail,
    errorMessage,
    handleCreateAccount,
    handleResendConfirmation,
    handleGoogleSignUp,
    markTouched,
    fullNameError: showFullNameError ? fullNameProblem : undefined,
    fullNameValid,
    usernameError: showUsernameError ? usernameProblem : undefined,
    usernameValid,
    usernameHelper: USERNAME_HELPER,
    emailError: showEmailError ? emailProblem : undefined,
    emailValid,
    phoneError: showPhoneError ? phoneProblem : undefined,
    phoneValid,
    phoneHelper: PHONE_HELPER,
    passwordError: showPasswordError ? passwordProblem : undefined,
    passwordValid,
    passwordHelper: PASSWORD_HELPER,
    passwordSuccess: passwordValid
      ? "Password meets the requirements."
      : undefined,
    confirmPasswordError: showConfirmError ? confirmProblem : undefined,
    confirmPasswordSuccess: confirmPasswordValid
      ? "Passwords match."
      : undefined,
    confirmPasswordValid,
    emergencyContactNameValid,
    emergencyContactPhoneError: showEmergencyPhoneError
      ? emergencyPhoneProblem
      : undefined,
    emergencyContactPhoneValid: emergencyPhoneValid,
  };
}
