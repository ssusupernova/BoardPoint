import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, Text, TextInput, View, type TextStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/backend/config/supabase';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { PrimaryButton } from '@/components/ui/PrimaryButton/PrimaryButton';
import { routes } from '@/routes';
import {
  saveAccountProfile,
  setProfileDraft,
  useAccountProfile,
  useProfileDraft,
} from '@/services/accountProfile';
import { authService, useAuthSession } from '@/services/auth';
import { uploadAvatar, useAvatarUrl } from '@/services/avatar';
import { colors } from '@/theme';
import { toErrorMessage } from '@/utils/errors';
import { goBackOr } from '@/utils/navigation';
import {
  PH_PHONE_ERROR,
  formatPhPhoneForDisplay,
  isValidPhPhone,
  normalizePhPhoneForStorage,
  sanitizePhPhoneInput,
} from '@/utils/phone';
import { styles } from '@/screens/EditProfileScreen/EditProfileScreen.styles';

const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const webInputReset =
  Platform.OS === 'web'
    ? ({ outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent' } as unknown as TextStyle)
    : {};

interface PickedAvatar {
  base64: string;
  mimeType?: string | null;
  uri: string;
}

interface DraftFields {
  fullName?: string;
  email?: string;
  username?: string;
  phone?: string;
  currentPassword?: string;
}

/**
 * Landlord Edit Profile — shares the same visual layout and field styling as
 * the renter EditProfileScreen while preserving landlord verification
 * safeguards, draft tracking, and editable username support.
 */
export default function LandlordEditProfileScreen() {
  const { session } = useAuthSession();
  return session ? <ProfileEditor key={session.user.id} /> : null;
}

function ProfileEditor() {
  const { session } = useAuthSession();
  const userId = session?.user.id ?? null;
  const savedProfile = useAccountProfile(userId);
  const existingDraft = useProfileDraft(userId);
  const avatarUrl = useAvatarUrl(userId);

  const [draft, setDraft] = useState<DraftFields>(() =>
    existingDraft
      ? {
          fullName: existingDraft.fullName,
          email: existingDraft.email,
          username: existingDraft.username,
          phone: formatPhPhoneForDisplay(existingDraft.phone),
        }
      : {},
  );
  const [pickedAvatar, setPickedAvatar] = useState<PickedAvatar | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const savedName = session?.user.fullName ?? '';
  const savedEmail = session?.user.email ?? '';
  const savedUsername = session?.user.username ?? '';
  const savedPhone = formatPhPhoneForDisplay(savedProfile.phone);

  const fullName = draft.fullName ?? savedName;
  const email = draft.email ?? savedEmail;
  const username = draft.username ?? savedUsername;
  const phone = draft.phone ?? savedPhone;
  const currentPassword = draft.currentPassword ?? '';
  const emailChanged = email.trim().toLowerCase() !== savedEmail.trim().toLowerCase();

  useEffect(() => {
    if (!userId) return;
    const dirty =
      (draft.fullName ?? savedName).trim() !== savedName.trim() ||
      (draft.email ?? savedEmail).trim().toLowerCase() !== savedEmail.trim().toLowerCase() ||
      (draft.username ?? savedUsername).trim().toLowerCase() !== savedUsername.trim().toLowerCase() ||
      (draft.phone ?? savedPhone).trim() !== savedPhone.trim() ||
      Boolean(pickedAvatar);

    setProfileDraft(
      userId,
      dirty
        ? {
            fullName: draft.fullName ?? savedName,
            email: draft.email ?? savedEmail,
            username: draft.username ?? savedUsername,
            phone: draft.phone ?? savedPhone,
            photoUri: pickedAvatar?.uri ?? savedProfile.photoUri,
          }
        : null,
    );
  }, [
    draft,
    pickedAvatar,
    savedEmail,
    savedName,
    savedPhone,
    savedProfile.photoUri,
    savedUsername,
    userId,
  ]);

  if (!session || !userId) return null;

  const updateDraft = (patch: DraftFields) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handlePickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo access needed', 'Allow photo access to choose a profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.base64) {
      setError('We could not read that image. Please choose another one.');
      return;
    }
    setPickedAvatar({ base64: asset.base64, mimeType: asset.mimeType, uri: asset.uri });
  };

  const validate = (): string | null => {
    if (savedProfile.loading) return 'Please wait for your profile to load.';
    if (savedProfile.error) return `Could not load your phone: ${savedProfile.error}. Reopen Edit Profile to retry.`;
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) return 'Please enter your full name.';
    if (trimmedName.length > 120) return 'Full name is too long.';

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
      return 'Enter a valid email address.';
    }
    if (emailChanged && !currentPassword) {
      return 'Enter your current password to change your email address.';
    }

    const normalizedUsername = username.trim();
    if (
      normalizedUsername.length < 3 ||
      normalizedUsername.length > 30 ||
      !USERNAME_PATTERN.test(normalizedUsername)
    ) {
      return 'Username must be 3-30 characters using letters, numbers, dots, underscores, or hyphens.';
    }

    if (phone.trim() && !isValidPhPhone(phone)) {
      return PH_PHONE_ERROR;
    }

    return null;
  };

  const handleBack = () => {
    const dirty = Boolean(pickedAvatar) || Object.keys(draft).length > 0;
    if (!dirty) {
      goBackOr(routes.landlordProfile);
      return;
    }
    Alert.alert(
      'Discard unsaved changes?',
      'Your profile edits have not been saved yet.',
      [
        { text: 'Keep Editing', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            setProfileDraft(userId, null);
            goBackOr(routes.landlordProfile);
          },
        },
      ],
    );
  };

  const handleSave = async () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      setNotice(null);
      return;
    }

    setError(null);
    setNotice(null);
    setSaving(true);
    const messages: string[] = [];

    try {
      const trimmedName = fullName.trim();
      if (trimmedName !== savedName) {
        await authService.updateProfile({ fullName: trimmedName });
        messages.push('Name updated.');
      }

      const normalizedUsername = username.trim().toLowerCase();
      if (normalizedUsername !== savedUsername.trim().toLowerCase()) {
        await authService.updateUsername(normalizedUsername);
        messages.push('Username updated.');
      }

      if (pickedAvatar) {
        await uploadAvatar({ base64: pickedAvatar.base64, mimeType: pickedAvatar.mimeType });
        setPickedAvatar(null);
        messages.push('Profile photo updated.');
      }

      const normalizedPhone = phone.trim() ? normalizePhPhoneForStorage(phone) : '';
      if (normalizedPhone !== savedProfile.phone.trim()) {
        const { error: phoneError } = await supabase
          .from('profiles')
          .update({ phone: normalizedPhone })
          .eq('id', userId);
        if (phoneError) throw phoneError;
      }

      await saveAccountProfile(userId, {
        phone: normalizedPhone,
        photoUri: savedProfile.photoUri,
      });
      setProfileDraft(userId, null);

      if (emailChanged) {
        try {
          await authService.updateEmail(email.trim().toLowerCase(), currentPassword);
          messages.push(
            'Email change requested. Check your inbox to confirm the new email before it becomes your sign-in email.',
          );
          setNotice(messages.join(' '));
          return;
        } catch (cause) {
          const emailMsg = toErrorMessage(cause);
          const prefix = messages.length ? `${messages.join(' ')} ` : '';
          setError(`${prefix}Email was not changed: ${emailMsg}`);
          return;
        }
      }

      goBackOr(routes.landlordProfile);
    } catch (cause) {
      const prefix = messages.length ? `${messages.join(' ')} ` : '';
      setError(`${prefix}${toErrorMessage(cause)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <PageHeader
        title="Edit Profile"
        subtitle="Keep your account details up to date"
        onBack={handleBack}
      />

      <View style={styles.hero}>
        <Pressable
          onPress={() => void handlePickAvatar()}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          style={({ pressed }) => [styles.avatarWrap, pressed && styles.changePhotoPressed]}
        >
          <View style={styles.avatarRing}>
            <ProfileAvatar
              name={savedName || 'BoardPoint user'}
              uri={pickedAvatar?.uri ?? avatarUrl.url}
              avatarUrl={savedProfile.photoUri}
              size={90}
            />
          </View>
          <View style={styles.cameraBadge}>
            <Ionicons name="camera" size={14} color={colors.ivory} />
          </View>
        </Pressable>
        <Pressable
          onPress={() => void handlePickAvatar()}
          accessibilityRole="button"
          accessibilityLabel="Change photo"
        >
          <Text style={styles.changePhoto}>Change Photo</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Personal information</Text>
        <View style={styles.card}>
          <View style={styles.field}>
            <Text style={styles.label}>Full name</Text>
            <TextInput
              value={fullName}
              onChangeText={(value) => updateDraft({ fullName: value })}
              onFocus={() => setFocusedField('fullName')}
              onBlur={() => setFocusedField(null)}
              placeholder="Your full name"
              placeholderTextColor={colors.textDisabled}
              autoCapitalize="words"
              style={[styles.input, focusedField === 'fullName' && styles.inputFocused, webInputReset]}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email address</Text>
            <TextInput
              value={email}
              onChangeText={(value) => updateDraft({ email: value })}
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              placeholder="you@example.com"
              placeholderTextColor={colors.textDisabled}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              style={[styles.input, focusedField === 'email' && styles.inputFocused, webInputReset]}
            />
            <Text style={styles.helper}>
              {emailChanged
                ? 'Changing your email requires your current password and email confirmation.'
                : 'This is your sign-in email.'}
            </Text>
          </View>

          {emailChanged ? (
            <View style={styles.field}>
              <Text style={styles.label}>Current password (for email change)</Text>
              <TextInput
                value={currentPassword}
                onChangeText={(value) => updateDraft({ currentPassword: value })}
                onFocus={() => setFocusedField('currentPassword')}
                onBlur={() => setFocusedField(null)}
                placeholder="Enter current password"
                placeholderTextColor={colors.textDisabled}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                style={[
                  styles.input,
                  focusedField === 'currentPassword' && styles.inputFocused,
                  webInputReset,
                ]}
              />
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              value={username}
              onChangeText={(value) => updateDraft({ username: value })}
              onFocus={() => setFocusedField('username')}
              onBlur={() => setFocusedField(null)}
              placeholder="Choose a username"
              placeholderTextColor={colors.textDisabled}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.input, focusedField === 'username' && styles.inputFocused, webInputReset]}
            />
            <Text style={styles.helper}>
              Letters, numbers, dots, underscores and hyphens (3-30).
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Mobile number</Text>
            <TextInput
              value={phone}
              onChangeText={(value) => updateDraft({ phone: sanitizePhPhoneInput(value, phone) })}
              onFocus={() => setFocusedField('phone')}
              onBlur={() => setFocusedField(null)}
              placeholder="09XXXXXXXXX"
              placeholderTextColor={colors.textDisabled}
              keyboardType="phone-pad"
              style={[styles.input, focusedField === 'phone' && styles.inputFocused, webInputReset]}
            />
          </View>
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.helper}>{notice}</Text> : null}

      <View style={styles.submit}>
        <PrimaryButton
          label="Save Changes"
          onPress={() => void handleSave()}
          loading={saving}
          accessibilityLabel="Save profile changes"
        />
      </View>
      <Text style={styles.note}>
        Landlord verification status is read-only and managed by administrators.
      </Text>
    </ScreenContainer>
  );
}
