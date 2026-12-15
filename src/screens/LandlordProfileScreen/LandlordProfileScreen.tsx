
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ComponentProps } from 'react';
import {
    ActivityIndicator,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { LandlordBottomBar } from '@/components/landlord/LandlordBottomBar';

import { routes } from '@/routes';
import {
    useAccountProfile,
    useAccountStanding,
    useProfileDraft,
} from '@/services/accountProfile';
import { authService, useAuthSession } from '@/services/auth';

import {
    removeCover,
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
  const [signingOut, setSigningOut] = useState(false);

  const [showCoverOptions, setShowCoverOptions] =
    useState(false);

  const [showSignOut, setShowSignOut] =
    useState(false);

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

  const handleCoverUpload = async () => {
    if (coverBusy) return;

    setShowCoverOptions(false);
    setError(null);
    setNotice(null);
    setCoverBusy(true);

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setError(
          'Please allow photo access to choose a cover image.',
        );
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [16, 9],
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

      await uploadCover({
        base64: asset.base64,
        mimeType: asset.mimeType,
      });

      setNotice('Your cover photo has been updated.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update your cover photo.',
      );
    } finally {
      setCoverBusy(false);
    }
  };

  const handleRemoveCover = async () => {
    if (coverBusy) return;

    setShowCoverOptions(false);
    setCoverBusy(true);
    setError(null);
    setNotice(null);

    try {
      await removeCover();
      setNotice('Your cover photo has been removed.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to remove your cover photo.',
      );
    } finally {
      setCoverBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);
    setError(null);
    setNotice(null);

    try {
      await authService.signOut();

      setShowSignOut(false);

      router.replace(routes.signIn);
    } catch (err) {
      setShowSignOut(false);

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign out. Please try again.',
      );
    } finally {
      setSigningOut(false);
    }
  };

  const navigate = (route: Href) => {
    router.push(route);
  };

  const handleContinueEditing = () => {
    setShowSignOut(false);
    router.push(routes.landlordProfileEdit);
  };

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
          <View style={styles.identityCard}>
            <View style={styles.cover}>
              {cover.url ? (
                <Image
                  source={{ uri: cover.url }}
                  style={styles.coverImage}
                  resizeMode="cover"
                />
              ) : (
                <LinearGradient
                  colors={[
                    '#E6C5A6',
                    '#FDECD8',
                    '#98C5E2',
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.coverImage}
                >
                  <View style={styles.coverCircleOne} />
                  <View style={styles.coverCircleTwo} />
                </LinearGradient>
              )}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change cover photo"
                disabled={coverBusy}
                onPress={() =>
                  setShowCoverOptions(true)
                }
                style={styles.coverCamera}
              >
                {coverBusy ? (
                  <ActivityIndicator
                    size="small"
                    color="#BF7E46"
                  />
                ) : (
                  <Ionicons
                    name="camera-outline"
                    size={19}
                    color="#BF7E46"
                  />
                )}
              </Pressable>
            </View>

            <View style={styles.identityContent}>
              {/* AVATAR */}
              <View style={styles.avatarContainer}>
                <View style={styles.avatarBorder}>
                  <ProfileAvatar
                    name={fullName}
                    uri={avatar.url}
                    avatarUrl={accountProfile.photoUri}
                    size={86}
                  />
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Edit profile photo"
                  onPress={() =>
                    navigate(routes.landlordProfileEdit)
                  }
                  style={styles.avatarCamera}
                >
                  <Ionicons
                    name="camera-outline"
                    size={16}
                    color="#FFFFFF"
                  />
                </Pressable>
              </View>

              <Text
                style={styles.fullName}
                numberOfLines={2}
              >
                {fullName}
              </Text>

              {username ? (
                <Text
                  style={styles.username}
                  numberOfLines={1}
                >
                  @{username}
                </Text>
              ) : null}

              <View
                style={[
                  styles.roleBadge,
                  verificationTone.badge,
                ]}
              >
                <Ionicons
                  name={verificationMeta.icon}
                  size={15}
                  color={verificationTone.color}
                />

                <Text
                  style={[
                    styles.roleBadgeText,
                    verificationTone.text,
                  ]}
                >
                  {standing.loading
                    ? 'Checking status…'
                    : verificationMeta.label}
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                onPress={() =>
                  navigate(routes.landlordProfileEdit)
                }
                style={({ pressed }) => [
                  styles.editButton,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="create-outline"
                  size={17}
                  color="#BF7E46"
                />

                <Text style={styles.editButtonText}>
                  Edit Profile
                </Text>
              </Pressable>
            </View>
          </View>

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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            disabled={signingOut}
            onPress={() => setShowSignOut(true)}
            style={({ pressed }) => [
              styles.signOutButton,
              pressed && styles.pressed,
              signingOut && styles.disabled,
            ]}
          >
            {signingOut ? (
              <ActivityIndicator
                size="small"
                color="#B75C51"
              />
            ) : (
              <Ionicons
                name="log-out-outline"
                size={21}
                color="#B75C51"
              />
            )}

            <Text style={styles.signOutText}>
              {signingOut
                ? 'Signing out...'
                : 'Sign Out'}
            </Text>
          </Pressable>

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

      {/* COVER PHOTO OPTIONS */}
      <Modal
        visible={showCoverOptions}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setShowCoverOptions(false)
        }
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons
                name="image-outline"
                size={25}
                color="#BF7E46"
              />
            </View>

            <Text style={styles.modalTitle}>
              Cover Photo
            </Text>

            <Text style={styles.modalDescription}>
              Personalize your profile with a cover photo.
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() => void handleCoverUpload()}
            >
              <Text style={styles.primaryButtonText}>
                {cover.url
                  ? 'Replace Photo'
                  : 'Choose Photo'}
              </Text>
            </Pressable>

            {cover.url ? (
              <Pressable
                style={styles.removeButton}
                onPress={() => void handleRemoveCover()}
              >
                <Text style={styles.removeButtonText}>
                  Remove Photo
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              style={styles.cancelButton}
              onPress={() =>
                setShowCoverOptions(false)
              }
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* SIGN OUT CONFIRMATION */}
      <Modal
        visible={showSignOut}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!signingOut) {
            setShowSignOut(false);
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.logoutModalIcon}>
              <Ionicons
                name="log-out-outline"
                size={26}
                color="#B75C51"
              />
            </View>

            <Text style={styles.modalTitle}>
              {draft
                ? 'Sign out with unsaved changes?'
                : 'Sign out?'}
            </Text>

            <Text style={styles.modalDescription}>
              {draft
                ? 'Your profile edits haven’t been saved yet and will be lost if you sign out.'
                : 'Are you sure you want to sign out of your BoardPoint account?'}
            </Text>

            {draft ? (
              <Pressable
                disabled={signingOut}
                style={({ pressed }) => [
                  styles.continueEditingButton,
                  pressed && styles.pressed,
                  signingOut && styles.disabled,
                ]}
                onPress={handleContinueEditing}
              >
                <Text style={styles.continueEditingText}>
                  Continue Editing
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              disabled={signingOut}
              style={[
                styles.confirmSignOutButton,
                draft && styles.confirmSignOutSpaced,
                signingOut && styles.disabled,
              ]}
              onPress={() => void handleSignOut()}
            >
              {signingOut ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {draft ? 'Discard & Sign Out' : 'Sign Out'}
                </Text>
              )}
            </Pressable>

            <Pressable
              disabled={signingOut}
              style={styles.cancelButton}
              onPress={() => setShowSignOut(false)}
            >
              <Text style={styles.cancelButtonText}>
                {draft ? 'Cancel' : 'Stay Signed In'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
