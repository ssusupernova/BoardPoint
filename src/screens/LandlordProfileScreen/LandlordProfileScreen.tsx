
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ComponentProps } from 'react';
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePhotoManager } from '@/components/common/PhotoManagerModal/PhotoManagerModal';
import { ProfileIdentityCard } from '@/components/common/ProfileIdentityCard/ProfileIdentityCard';
import { SignOutConfirmation } from '@/components/common/SignOutConfirmation/SignOutConfirmation';
import { tabClearance } from '@/components/navigation/FloatingBottomNavigation/FloatingBottomNavigation.styles';

import { routes } from '@/routes';
import {
    setProfileDraft,
    useAccountProfile,
    useAccountStanding,
    useProfileDraft,
} from '@/services/accountProfile';
import { useAuthSession } from '@/services/auth';

import { colors } from '@/theme';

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
    color: colors.infoText,
  },
  pending: {
    badge: styles.verificationPending,
    text: styles.verificationPendingText,
    color: colors.badgeText,
  },
  urgent: {
    badge: styles.verificationUrgent,
    text: styles.verificationUrgentText,
    color: colors.error,
  },
  neutral: {
    badge: styles.verificationNeutral,
    text: styles.verificationNeutralText,
    color: colors.textSecondary,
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
                color={colors.caramel}
              />
            </View>

            <Text style={styles.settingLabel}>
              {item.label}
            </Text>

            <Ionicons
              name="chevron-forward"
              size={17}
              color={colors.textDisabled}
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

  const { avatar, cover, open, modal } = usePhotoManager(userId);
  const accountProfile = useAccountProfile(userId);
  const draft = useProfileDraft(userId);
  const standing = useAccountStanding(
    session?.user.email ?? null,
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

  const navigate = (route: Href) => {
    router.push(route);
  };

  const handleContinueEditing = () => {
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
              paddingBottom: tabClearance(insets.bottom),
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

          {standing.error ? (
            <View
              style={styles.errorCard}
              accessibilityLiveRegion="polite"
            >
              <Ionicons
                name="alert-circle-outline"
                size={21}
                color={colors.error}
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
                color={colors.error}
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
                color={colors.badgeText}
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
            onPressCoverPhoto={() => open('cover')}
            onPressAvatar={() => open('avatar')}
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
                  : standing.error || !standing.accountStatus ? 'Unavailable' : suspended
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

      </View>

      {modal}
    </View>
  );
}
