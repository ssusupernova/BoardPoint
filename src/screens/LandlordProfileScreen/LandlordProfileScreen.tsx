
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ComponentProps } from 'react';
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhotoManagerModal } from '@/components/common/PhotoManagerModal/PhotoManagerModal';
import { ProfileIdentityCard } from '@/components/common/ProfileIdentityCard/ProfileIdentityCard';
import { SignOutConfirmation } from '@/components/common/SignOutConfirmation/SignOutConfirmation';
import { LandlordBottomBar } from '@/components/landlord/LandlordBottomBar';

import { routes } from '@/routes';
import {
    setProfileDraft,
    useAccountProfile,
    useAccountStanding,
    useProfileDraft,
} from '@/services/accountProfile';
import { useAuthSession } from '@/services/auth';

import {
    removeAvatar,
    removeCover,
    uploadAvatar,
    uploadCover,
    useAvatarUrl,
    useCoverUrl,
} from '@/services/avatar';
import type { LandlordVerificationState } from '@/services/admin/types';

import { styles } from './LandlordProfileScreen.styles';

type IconName = ComponentProps<typeof Ionicons>['name'];

type VerificationTone = 'verified' | 'pending' | 'urgent' | 'neutral';

const VERIFICATION_META: Record<
  LandlordVerificationState,
  { label: string; icon: IconName; tone: VerificationTone }
> = {
  verified: {
    label: 'Verified landlord',
    icon: 'checkmark-circle',
    tone: 'verified',
  },
  pending: {
    label: 'Verification in review',
    icon: 'time-outline',
    tone: 'pending',
  },
  resubmitted: {
    label: 'Verification in review',
    icon: 'time-outline',
    tone: 'pending',
  },
  info_requested: {
    label: 'Verification: action needed',
    icon: 'alert-circle-outline',
    tone: 'urgent',
  },
  rejected: {
    label: 'Verification needs attention',
    icon: 'close-circle-outline',
    tone: 'urgent',
  },
  unverified: {
    label: 'Not verified yet',
    icon: 'ellipse-outline',
    tone: 'neutral',
  },
};

const VERIFICATION_TONES: Record<
  VerificationTone,
  { badge: object; text: object; color: string }
> = {
  verified: {
    badge: styles.verificationVerified,
    text: styles.verificationVerifiedText,
    color: '#547E99',
  },
  pending: {
    badge: styles.verificationPending,
    text: styles.verificationPendingText,
    color: '#8A6338',
  },
  urgent: {
    badge: styles.verificationUrgent,
    text: styles.verificationUrgentText,
    color: '#B34F47',
  },
  neutral: {
    badge: styles.verificationNeutral,
    text: styles.verificationNeutralText,
    color: '#7C6B5E',
  },
};

type SettingItem = {
  label: string;
  icon: IconName;
  route: Href;
};

const ACCOUNT_SETTINGS: SettingItem[] = [
  {
    label: 'Password & Security',
    icon: 'lock-closed-outline',
    route: routes.landlordChangePassword,
  },
  {
    label: 'Notification Preferences',
    icon: 'notifications-outline',
    route: routes.landlordNotificationSettings,
  },
  {
    label: 'Landlord Verification',
    icon: 'shield-checkmark-outline',
    route: routes.landlordVerification,
  },
];

const SUPPORT_SETTINGS: SettingItem[] = [
  {
    label: 'Help & Support',
    icon: 'help-circle-outline',
    route: routes.landlordSetting('help'),
  },
  {
    label: 'Privacy Policy',
    icon: 'shield-outline',
    route: routes.landlordSetting('privacy'),
  },
  {
    label: 'Terms & Conditions',
    icon: 'document-text-outline',
    route: routes.landlordSetting('terms'),
  },
];

type SettingsGroupProps = {
  title: string;
  items: SettingItem[];
  onNavigate: (route: Href) => void;
};

function SettingsGroup({
  title,
  items,
  onNavigate,
}: SettingsGroupProps) {
  return (
    <View style={styles.settingsSection}>
      <Text style={styles.sectionTitle}>
        {title}
      </Text>

      <View style={styles.settingsCard}>
        {items.map((item, index) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            onPress={() => onNavigate(item.route)}
            style={({ pressed }) => [
              styles.settingsRow,
              index < items.length - 1 &&
                styles.settingsDivider,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.settingIcon}>
              <Ionicons
                name={item.icon}
                size={20}
                color="#BF7E46"
              />
            </View>

            <Text style={styles.settingLabel}>
              {item.label}
            </Text>

            <Ionicons
              name="chevron-forward"
              size={17}
              color="#9C897B"
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function LandlordProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useAuthSession();

  const userId = session?.user.id ?? null;

  const avatar = useAvatarUrl(userId);
  const cover = useCoverUrl(userId);
  const accountProfile = useAccountProfile(userId);
  const draft = useProfileDraft(userId);
  const standing = useAccountStanding(
    session?.user.email ?? null,
  );

  const [coverBusy, setCoverBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [photoTarget, setPhotoTarget] = useState<'avatar' | 'cover' | null>(null);

  const [error, setError] = useState<string | null>(
    null,
  );

  const [notice, setNotice] = useState<string | null>(
    null,
  );

  if (!session) {
    return null;
  }

  const fullName =
    session.user.fullName?.trim() || 'BoardPoint user';

  const username =
    session.user.username?.trim() || '';

  const suspended = standing.accountStatus === 'suspended';
  const verificationMeta =
    VERIFICATION_META[standing.verification];
  const verificationTone =
    VERIFICATION_TONES[verificationMeta.tone];

  const handlePhotoUpload = async (target: 'avatar' | 'cover') => {
    if (avatarBusy || coverBusy) return;

    const setBusy = target === 'avatar' ? setAvatarBusy : setCoverBusy;
    const label = target === 'avatar' ? 'profile photo' : 'cover photo';
    setPhotoTarget(null);
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setError(
          `Please allow photo access to choose a ${label}.`,
        );
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: target === 'avatar' ? [1, 1] : [16, 9],
          quality: 0.8,
          base64: true,
        });

      if (result.canceled) return;

      const asset = result.assets[0];

      if (!asset?.base64) {
        throw new Error(
          'Unable to read this image. Please choose another photo.',
        );
      }

      if (target === 'avatar') {
        await uploadAvatar({
          base64: asset.base64,
          mimeType: asset.mimeType,
        });
      } else {
        await uploadCover({
          base64: asset.base64,
          mimeType: asset.mimeType,
        });
      }

      setNotice(`Your ${label} has been updated.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Unable to update your ${label}.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (avatarBusy || coverBusy) return;

    const target = photoTarget;
    if (!target) return;
    const setBusy = target === 'avatar' ? setAvatarBusy : setCoverBusy;
    const label = target === 'avatar' ? 'profile photo' : 'cover photo';
    setPhotoTarget(null);
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      if (target === 'avatar') await removeAvatar();
      else await removeCover();
      setNotice(`Your ${label} has been removed.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Unable to remove your ${label}.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const navigate = (route: Href) => {
    router.push(route);
  };

  const handleContinueEditing = () => {
    router.push(routes.landlordProfileEdit);
  };

  const hasTargetPhoto =
    photoTarget === 'avatar'
      ? Boolean(avatar.url || accountProfile.photoUri)
      : Boolean(cover.url);

  return (
    <View style={styles.page}>
      <StatusBar style="dark" />

      <View style={styles.mobileContainer}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: insets.top + 18,
              paddingBottom: insets.bottom + 132,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* PAGE TITLE */}
          <View style={styles.header}>
            <Text style={styles.pageTitle}>
              Profile
            </Text>

            <Text style={styles.pageSubtitle}>
              Manage your account and preferences.
            </Text>
          </View>

          {/* LOCAL ACTION FEEDBACK */}
          {error ? (
            <View
              style={styles.errorCard}
              accessibilityLiveRegion="polite"
            >
              <Ionicons
                name="alert-circle-outline"
                size={21}
                color="#B34F47"
              />

              <Text style={styles.errorText}>
                {error}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss error"
                onPress={() => setError(null)}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color="#B34F47"
                />
              </Pressable>
            </View>
          ) : null}

          {notice ? (
            <View style={styles.noticeCard}>
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color="#527C5B"
              />

              <Text style={styles.noticeText}>
                {notice}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss message"
                onPress={() => setNotice(null)}
              >
                <Ionicons
                  name="close"
                  size={19}
                  color="#527C5B"
                />
              </Pressable>
            </View>
          ) : null}

          {standing.error ? (
            <View
              style={styles.errorCard}
              accessibilityLiveRegion="polite"
            >
              <Ionicons
                name="alert-circle-outline"
                size={21}
                color="#B34F47"
              />

              <Text style={styles.errorText}>
                {standing.error}
              </Text>
            </View>
          ) : null}

          {suspended ? (
            <View
              style={styles.suspendedBanner}
              accessibilityRole="alert"
            >
              <Ionicons
                name="alert-circle"
                size={19}
                color="#B34F47"
              />

              <Text style={styles.suspendedText}>
                Your account is suspended
                {standing.suspensionReason
                  ? `: ${standing.suspensionReason}`
                  : '.'}{' '}
                Contact support if you have questions about
                this decision.
              </Text>
            </View>
          ) : null}

          {draft ? (
            <View style={styles.unsavedCard}>
              <Ionicons
                name="create-outline"
                size={18}
                color="#8A6338"
              />

              <Text style={styles.unsavedText}>
                You have unsaved profile changes.
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Continue editing your profile"
                onPress={handleContinueEditing}
                style={({ pressed }) => [
                  styles.unsavedButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.unsavedButtonText}>
                  Continue
                </Text>
              </Pressable>
            </View>
          ) : null}

          {/* PROFILE IDENTITY CARD */}
          <ProfileIdentityCard
            fullName={fullName}
            username={username}
            avatarUri={avatar.url}
            fallbackAvatarUrl={accountProfile.photoUri}
            coverUrl={cover.url}
            coverBusy={coverBusy}
            avatarBusy={avatarBusy}
            onPressCoverPhoto={() => setPhotoTarget('cover')}
            onPressAvatar={() => setPhotoTarget('avatar')}
            onPressEditProfile={() => navigate(routes.landlordProfileEdit)}
            badge={
              <View style={[styles.roleBadge, verificationTone.badge]}>
                <Ionicons
                  name={verificationMeta.icon}
                  size={15}
                  color={verificationTone.color}
                />
                <Text style={[styles.roleBadgeText, verificationTone.text]}>
                  {standing.loading ? 'Checking status…' : verificationMeta.label}
                </Text>
              </View>
            }
            infoItems={[
              { label: 'Account', value: 'Landlord' },
              {
                label: 'Standing',
                value: standing.loading
                  ? 'Checking…'
                  : suspended
                    ? 'Suspended'
                    : 'Active',
              },
            ]}
          />

          {/* ACCOUNT SETTINGS */}
          <SettingsGroup
            title="Account & Security"
            items={ACCOUNT_SETTINGS}
            onNavigate={navigate}
          />

          {/* SUPPORT SETTINGS */}
          <SettingsGroup
            title="Support & Information"
            items={SUPPORT_SETTINGS}
            onNavigate={navigate}
          />

          {/* SIGN OUT */}
          <View style={styles.signOutButtonWrap}>
            <SignOutConfirmation
              hasUnsavedDraft={Boolean(draft)}
              onContinueEditing={handleContinueEditing}
              onBeforeSignOut={() => {
                if (userId) setProfileDraft(userId, null);
              }}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerBrand}>
              BoardPoint
            </Text>

            <Text style={styles.footerText}>
              Your rental space, simplified.
            </Text>
          </View>
        </ScrollView>

        {/* FIXED NAVIGATION */}
        <LandlordBottomBar active="profile" />
      </View>

      <PhotoManagerModal
        visible={photoTarget !== null}
        title={photoTarget === 'avatar' ? 'Profile Photo' : 'Cover Photo'}
        description={
          photoTarget === 'avatar'
            ? 'Choose a clear square photo for your profile picture.'
            : 'Choose a landscape photo for your profile background.'
        }
        busy={avatarBusy || coverBusy}
        hasPhoto={hasTargetPhoto}
        onChoose={() => {
          const target = photoTarget;
          if (target) void handlePhotoUpload(target);
        }}
        onRemove={() => void handleRemovePhoto()}
        onClose={() => setPhotoTarget(null)}
      />
    </View>
  );
}
