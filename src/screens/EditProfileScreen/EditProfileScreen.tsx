import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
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

interface PickedAvatar {
  base64: string;
  mimeType?: string | null;
  uri: string;
}

interface ProfileDraft {
  username?: string;
  mobile?: string;
  emergencyName?: string;
  emergencyRelationship?: string;
  emergencyPhone?: string;
}

/**
 * Edits the renter's account identity (username, photo) and contact details.
 * Full name and email remain account-managed elsewhere.
 */
export default function EditProfileScreen() {
  const router = useRouter();
  const { session } = useAuthSession();
  const contact = useRenterContact();
  const avatarUrl = useAvatarUrl(session?.user.id ?? null);

  const [draft, setDraft] = useState<ProfileDraft>({});
  const [avatar, setAvatar] = useState<PickedAvatar | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Draft values win once edited; until then the fields track the loaded
  // profile without pushing state from an effect.
  const username = draft.username ?? session?.user.username ?? '';
  const mobile = draft.mobile ?? contact.mobile;
  const emergencyName = draft.emergencyName ?? contact.emergencyContactName;
  const emergencyRelationship =
    draft.emergencyRelationship ?? contact.emergencyContactRelationship;
  const emergencyPhone = draft.emergencyPhone ?? contact.emergencyContactPhone;

  const updateDraft = (patch: ProfileDraft) => {
    setDraft((previous) => ({ ...previous, ...patch }));
  };

  const handlePickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Photo access needed',
        'Allow photo access to choose a profile picture.',
      );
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
    setAvatar({ base64: asset.base64, mimeType: asset.mimeType, uri: asset.uri });
  };

  const validate = (): string | null => {
    const normalizedUsername = username.trim();
    if (
      normalizedUsername.length < 3 ||
      normalizedUsername.length > 30 ||
      !USERNAME_PATTERN.test(normalizedUsername)
    ) {
      return 'Username must be 3-30 characters using letters, numbers, dots, underscores, or hyphens.';
    }
    if (mobile.trim() && !PHONE_PATTERN.test(mobile.trim())) {
      return 'Enter a valid mobile number, or leave it blank.';
    }
    if (emergencyPhone.trim() && !PHONE_PATTERN.test(emergencyPhone.trim())) {
      return 'Enter a valid emergency contact number, or leave it blank.';
    }
    if (emergencyPhone.trim() && !emergencyName.trim()) {
      return 'Add the emergency contact’s name along with their number.';
    }
    return null;
  };

  const handleSave = async () => {
    if (!session) return;
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const normalizedUsername = username.trim().toLowerCase();
      if (normalizedUsername !== session.user.username) {
        await authService.updateUsername(normalizedUsername);
      }
      if (avatar) {
        await uploadAvatar({ base64: avatar.base64, mimeType: avatar.mimeType });
      }
      await saveRenterContact({
        mobile: mobile.trim(),
        emergencyContact: '',
        emergencyContactName: emergencyName.trim(),
        emergencyContactPhone: emergencyPhone.trim(),
        emergencyContactRelationship: emergencyRelationship.trim(),
      });
      goBackOr(routes.renterProfile);
    } catch (cause) {
      setError(toErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <PageHeader
        title="Edit profile"
        subtitle="Update your photo, username and contact details"
        onBack={() => goBackOr(routes.renterProfile)}
      />

      <View style={styles.form}>
        <Pressable
          onPress={() => void handlePickAvatar()}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          style={({ pressed }) => [styles.avatarRow, pressed && styles.avatarRowPressed]}
        >
          <ProfileAvatar
            name={session?.user.fullName ?? 'BoardPoint user'}
            uri={avatar?.uri ?? avatarUrl.url}
            size={64}
          />
          <View style={styles.avatarCopy}>
            <Text style={styles.avatarAction}>Change profile photo</Text>
            <Text style={styles.avatarHint}>JPEG, PNG or WebP · up to 5 MB</Text>
          </View>
          <Ionicons name="camera-outline" size={22} color={colors.primary} />
        </Pressable>

        <View style={styles.readonly}>
          <Text style={styles.readonlyLabel}>Full name</Text>
          <Text style={styles.readonlyValue}>{session?.user.fullName ?? '—'}</Text>
        </View>

        <View style={styles.readonly}>
          <Text style={styles.readonlyLabel}>Email</Text>
          <Text style={styles.readonlyValue}>{session?.user.email ?? '—'}</Text>
        </View>

        <View>
          <Text style={styles.label}>Username</Text>
          <TextInput
            value={username}
            onChangeText={(value) => updateDraft({ username: value })}
            placeholder="Choose a username"
            placeholderTextColor={colors.textDisabled}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          <Text style={styles.fieldHint}>
            Letters, numbers, dots, underscores and hyphens · 3–30 characters.
          </Text>
        </View>

        <View>
          <Text style={styles.label}>Mobile number</Text>
          <TextInput
            value={mobile}
            onChangeText={(value) => updateDraft({ mobile: value })}
            placeholder="+63 9XX XXX XXXX"
            placeholderTextColor={colors.textDisabled}
            keyboardType="phone-pad"
            style={styles.input}
          />
        </View>

        <View style={styles.emergencySection}>
          <Text style={styles.sectionLabel}>Emergency contact</Text>
          <Text style={styles.sectionHint}>
            Shared with your landlord in case of an emergency. All fields are
            optional.
          </Text>
        </View>

        <View>
          <Text style={styles.label}>Contact name</Text>
          <TextInput
            value={emergencyName}
            onChangeText={(value) => updateDraft({ emergencyName: value })}
            placeholder="Full name"
            placeholderTextColor={colors.textDisabled}
            style={styles.input}
          />
        </View>

        <View>
          <Text style={styles.label}>Relationship</Text>
          <TextInput
            value={emergencyRelationship}
            onChangeText={(value) => updateDraft({ emergencyRelationship: value })}
            placeholder="e.g. Mother, Sibling, Friend"
            placeholderTextColor={colors.textDisabled}
            style={styles.input}
          />
        </View>

        <View>
          <Text style={styles.label}>Contact number</Text>
          <TextInput
            value={emergencyPhone}
            onChangeText={(value) => updateDraft({ emergencyPhone: value })}
            placeholder="+63 9XX XXX XXXX"
            placeholderTextColor={colors.textDisabled}
            keyboardType="phone-pad"
            style={styles.input}
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.submit}>
          <PrimaryButton
            label="Save changes"
            onPress={() => void handleSave()}
            loading={saving}
            accessibilityLabel="Save profile changes"
          />
        </View>

        <Text style={styles.note}>
          Your full name and email are tied to your BoardPoint account.
        </Text>

        <Text
          style={styles.link}
          onPress={() => router.push(routes.renterSetting('password'))}
          accessibilityRole="link"
        >
          Manage password & security
        </Text>
      </View>
    </ScreenContainer>
  );
}
