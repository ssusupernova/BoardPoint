import { useState } from 'react';
import { Alert, Platform, Pressable, Text, TextInput, View, type TextStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { PrimaryButton } from '@/components/ui/PrimaryButton/PrimaryButton';
import { routes } from '@/routes';
import { authService, useAuthSession } from '@/services/auth';
import { uploadAvatar, useAvatarUrl } from '@/services/avatar';
import { saveRenterContact, useRenterContact } from '@/services/profile';
import { colors } from '@/theme';
import { toErrorMessage } from '@/utils/errors';
import { goBackOr } from '@/utils/navigation';
import { styles } from './EditProfileScreen.styles';

const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;
const PHONE_PATTERN = /^[+()0-9\s-]{7,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const webInputReset = Platform.OS === 'web' ? ({ outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent' } as unknown as TextStyle) : {};

interface PickedAvatar { base64: string; mimeType?: string | null; uri: string; }
interface ProfileDraft { fullName?: string; email?: string; username?: string; mobile?: string; emergencyName?: string; emergencyRelationship?: string; emergencyPhone?: string; currentPassword?: string; }

export default function EditProfileScreen() {
  const { session } = useAuthSession();
  const contact = useRenterContact();
  const avatarUrl = useAvatarUrl(session?.user.id ?? null);

  const [draft, setDraft] = useState<ProfileDraft>({});
  const [avatar, setAvatar] = useState<PickedAvatar | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showEmergency, setShowEmergency] = useState(false);

  const fullName = draft.fullName ?? session?.user.fullName ?? '';
  const email = draft.email ?? session?.user.email ?? '';
  const username = draft.username ?? session?.user.username ?? '';
  const mobile = draft.mobile ?? contact.mobile;
  const emergencyName = draft.emergencyName ?? contact.emergencyContactName;
  const emergencyRelationship = draft.emergencyRelationship ?? contact.emergencyContactRelationship;
  const emergencyPhone = draft.emergencyPhone ?? contact.emergencyContactPhone;
  const currentPassword = draft.currentPassword ?? '';
  const hasEmergency = Boolean(emergencyName.trim() || emergencyRelationship.trim() || emergencyPhone.trim());
  const emailChanged = email.trim().toLowerCase() !== (session?.user.email ?? '').trim().toLowerCase();

  const updateDraft = (patch: ProfileDraft) => setDraft((previous) => ({ ...previous, ...patch }));

  const handlePickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert('Photo access needed', 'Allow photo access to choose a profile picture.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, base64: true });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.base64) { setError('We could not read that image. Please choose another one.'); return; }
    setAvatar({ base64: asset.base64, mimeType: asset.mimeType, uri: asset.uri });
  };

  const validate = (): string | null => {
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) return 'Please enter your full name.';
    if (trimmedName.length > 120) return 'Full name is too long.';
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) return 'Enter a valid email address.';
    if (emailChanged && !currentPassword) return 'Enter your current password to change your email address.';
    const normalizedUsername = username.trim();
    if (normalizedUsername.length < 3 || normalizedUsername.length > 30 || !USERNAME_PATTERN.test(normalizedUsername)) return 'Username must be 3-30 characters using letters, numbers, dots, underscores, or hyphens.';
    if (mobile.trim() && !PHONE_PATTERN.test(mobile.trim())) return 'Enter a valid mobile number, or leave it blank.';
    if (emergencyPhone.trim() && !PHONE_PATTERN.test(emergencyPhone.trim())) return 'Enter a valid emergency contact number, or leave it blank.';
    if (emergencyPhone.trim() && !emergencyName.trim()) return "Add the emergency contact's name along with their number.";
    return null;
  };

  const handleSave = async () => {
    if (!session) return;
    const problem = validate();
    if (problem) { setError(problem); setNotice(null); return; }
    setError(null); setNotice(null); setSaving(true);
    const messages: string[] = [];
    try {
      const trimmedName = fullName.trim();
      if (trimmedName !== session.user.fullName) {
        await authService.updateProfile({ fullName: trimmedName });
        messages.push('Name updated.');
      }

      const normalizedUsername = username.trim().toLowerCase();
      if (normalizedUsername !== session.user.username) {
        await authService.updateUsername(normalizedUsername);
        messages.push('Username updated.');
      }

      if (avatar) {
        await uploadAvatar({ base64: avatar.base64, mimeType: avatar.mimeType });
        setAvatar(null);
        messages.push('Profile photo updated.');
      }

      await saveRenterContact({
        mobile: mobile.trim(),
        emergencyContact: '',
        emergencyContactName: emergencyName.trim(),
        emergencyContactPhone: emergencyPhone.trim(),
        emergencyContactRelationship: emergencyRelationship.trim(),
      });
      // contact save is silent unless it was the only thing; avoid noisy success.

      if (emailChanged) {
        try {
          await authService.updateEmail(email.trim().toLowerCase(), currentPassword);
          messages.push('Email change requested. Check your inbox to confirm the new email before it becomes your sign-in email.');
          setNotice(messages.join(' '));
          return;
        } catch (cause) {
          const emailMsg = toErrorMessage(cause);
          const prefix = messages.length ? `${messages.join(' ')} ` : '';
          setError(`${prefix}Email was not changed: ${emailMsg}`);
          return;
        }
      }

      goBackOr(routes.renterProfile);
    } catch (cause) {
      const prefix = messages.length ? `${messages.join(' ')} ` : '';
      setError(`${prefix}${toErrorMessage(cause)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <PageHeader title="Edit Profile" subtitle="Keep your account details up to date" onBack={() => goBackOr(routes.renterProfile)} />

      <View style={styles.hero}>
        <Pressable onPress={() => void handlePickAvatar()} accessibilityRole="button" accessibilityLabel="Change profile photo" style={({ pressed }) => [styles.avatarWrap, pressed && styles.changePhotoPressed]}>
          <View style={styles.avatarRing}>
            <ProfileAvatar name={session?.user.fullName ?? 'BoardPoint user'} uri={avatar?.uri ?? avatarUrl.url} size={90} />
          </View>
          <View style={styles.cameraBadge}><Ionicons name="camera" size={14} color={colors.ivory} /></View>
        </Pressable>
        <Pressable onPress={() => void handlePickAvatar()} accessibilityRole="button" accessibilityLabel="Change photo">
          <Text style={styles.changePhoto}>Change Photo</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Personal information</Text>
        <View style={styles.card}>
          <View style={styles.field}>
            <Text style={styles.label}>Full name</Text>
            <TextInput value={fullName} onChangeText={(value) => updateDraft({ fullName: value })} placeholder="Your full name" placeholderTextColor={colors.textDisabled} autoCapitalize="words" style={[styles.input, webInputReset]} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Email address</Text>
            <TextInput value={email} onChangeText={(value) => updateDraft({ email: value })} placeholder="you@example.com" placeholderTextColor={colors.textDisabled} autoCapitalize="none" keyboardType="email-address" autoCorrect={false} style={[styles.input, webInputReset]} />
            <Text style={styles.helper}>{emailChanged ? 'Changing your email requires your current password and email confirmation.' : 'This is your sign-in email.'}</Text>
          </View>
          {emailChanged ? (
            <View style={styles.field}>
              <Text style={styles.label}>Current password (for email change)</Text>
              <TextInput value={currentPassword} onChangeText={(value) => updateDraft({ currentPassword: value })} placeholder="Enter current password" placeholderTextColor={colors.textDisabled} secureTextEntry autoCapitalize="none" autoCorrect={false} style={[styles.input, webInputReset]} />
            </View>
          ) : null}
          <View style={styles.field}>
            <Text style={styles.label}>Username</Text>
            <TextInput value={username} onChangeText={(value) => updateDraft({ username: value })} placeholder="Choose a username" placeholderTextColor={colors.textDisabled} autoCapitalize="none" autoCorrect={false} style={[styles.input, webInputReset]} />
            <Text style={styles.helper}>Letters, numbers, dots, underscores and hyphens (3-30).</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Mobile number</Text>
            <TextInput value={mobile} onChangeText={(value) => updateDraft({ mobile: value })} placeholder="+63 9XX XXX XXXX" placeholderTextColor={colors.textDisabled} keyboardType="phone-pad" style={[styles.input, webInputReset]} />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Emergency contact</Text>
        <View style={styles.card}>
          <Pressable onPress={() => setShowEmergency((v) => !v)} accessibilityRole="button" accessibilityLabel="Toggle emergency contact details" style={styles.emergencyHeader}>
            <View style={styles.emergencyTitleRow}>
              <View style={styles.emergencyIcon}><Ionicons name="people-outline" size={18} color={colors.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.emergencyTitle}>Emergency contact</Text>
                <Text style={styles.emergencyHint}>{hasEmergency ? 'Details saved for urgent situations.' : 'Optional, but helpful in an emergency.'}</Text>
              </View>
            </View>
            <Ionicons name={showEmergency || hasEmergency ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} />
          </Pressable>
          {(showEmergency || hasEmergency) ? (
            <>
              <View style={styles.divider} />
              <View style={styles.field}><Text style={styles.label}>Contact name</Text><TextInput value={emergencyName} onChangeText={(value) => updateDraft({ emergencyName: value })} placeholder="Full name" placeholderTextColor={colors.textDisabled} style={[styles.input, webInputReset]} /></View>
              <View style={styles.field}><Text style={styles.label}>Relationship</Text><TextInput value={emergencyRelationship} onChangeText={(value) => updateDraft({ emergencyRelationship: value })} placeholder="e.g. Mother, Sibling, Friend" placeholderTextColor={colors.textDisabled} style={[styles.input, webInputReset]} /></View>
              <View style={styles.field}><Text style={styles.label}>Contact number</Text><TextInput value={emergencyPhone} onChangeText={(value) => updateDraft({ emergencyPhone: value })} placeholder="+63 9XX XXX XXXX" placeholderTextColor={colors.textDisabled} keyboardType="phone-pad" style={[styles.input, webInputReset]} /></View>
            </>
          ) : null}
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.helper}>{notice}</Text> : null}
      <View style={styles.submit}>
        <PrimaryButton label="Save Changes" onPress={() => void handleSave()} loading={saving} accessibilityLabel="Save profile changes" />
      </View>
      <Text style={styles.note}>Profile photo and contact details are stored securely for your account.</Text>
    </ScreenContainer>
  );
}
