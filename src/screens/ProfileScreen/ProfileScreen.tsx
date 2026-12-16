import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { PhotoManagerModal } from '@/components/common/PhotoManagerModal/PhotoManagerModal';
import { ProfileIdentityCard } from '@/components/common/ProfileIdentityCard/ProfileIdentityCard';
import { SignOutConfirmation } from '@/components/common/SignOutConfirmation/SignOutConfirmation';
import { RenterScreen } from '@/components/navigation/RenterScreen/RenterScreen';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import { StatusBadge } from '@/components/renter/StatusBadge/StatusBadge';
import { DetailRow } from '@/components/renter/settings/DetailRow/DetailRow';
import { SettingRow } from '@/components/renter/settings/SettingRow/SettingRow';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import {
  removeAvatar,
  removeCover,
  uploadAvatar,
  uploadCover,
  useAvatarUrl,
  useCoverUrl,
} from '@/services/avatar';
import { useRenterBillingState } from '@/services/renterBilling';
import { formatPeso } from '@/utils/currency';
import { MONTH_ABBRS, parseISODate } from '@/utils/date';
import { useRouter } from 'expo-router';
import { styles } from './ProfileScreen.styles';

function formatLeasePeriod(startIso: string, endIso: string): string {
  const start = parseISODate(startIso);
  const end = parseISODate(endIso);
  if (!start || !end) return '';
  const sameYear = start.getFullYear() === end.getFullYear();
  const startLabel = `${start.getDate()} ${MONTH_ABBRS[start.getMonth()]}${sameYear ? '' : ` ${start.getFullYear()}`}`;
  const endLabel = `${end.getDate()} ${MONTH_ABBRS[end.getMonth()]} ${end.getFullYear()}`;
  return `${startLabel} - ${endLabel}`;
}

function ordinal(day: number): string {
  const suffixes = ['th', 'st', 'nd', 'rd'];
  const value = day % 100;
  return `${day}${suffixes[(value - 20) % 10] ?? suffixes[value] ?? suffixes[0]}`;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { session } = useAuthSession();
  const avatar = useAvatarUrl(session?.user.id ?? null);
  const cover = useCoverUrl(session?.user.id ?? null);
  const { tenancy, loading, error, reload } = useRenterBillingState(true);
  const [coverBusy, setCoverBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [photoTarget, setPhotoTarget] = useState<'avatar' | 'cover' | null>(null);

  if (!session) return null;
  const fullName = session.user.fullName;
  const verified = tenancy !== null;
  const fallbackAvatarUrl = (session.user as { avatarUrl?: string | null }).avatarUrl ?? null;

  const pickAndUploadPhoto = async (target: 'avatar' | 'cover') => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Photo access needed',
        `Allow photo access to choose a ${target === 'avatar' ? 'profile' : 'cover'} photo.`,
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: target === 'avatar' ? [1, 1] : [16, 9],
      quality: 0.8,
      base64: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.base64) {
      Alert.alert('Could not read image', 'Please choose another image.');
      return;
    }
    const setBusy = target === 'avatar' ? setAvatarBusy : setCoverBusy;
    setBusy(true);
    try {
      if (target === 'avatar') {
        await uploadAvatar({ base64: asset.base64, mimeType: asset.mimeType });
      } else {
        await uploadCover({ base64: asset.base64, mimeType: asset.mimeType });
      }
    } catch (error) {
      Alert.alert(
        target === 'avatar' ? 'Profile photo' : 'Cover photo',
        error instanceof Error ? error.message : 'Could not update the photo.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    const target = photoTarget;
    if (!target) return;
    setPhotoTarget(null);
    const setBusy = target === 'avatar' ? setAvatarBusy : setCoverBusy;
    setBusy(true);
    try {
      if (target === 'avatar') await removeAvatar();
      else await removeCover();
    } catch (error) {
      Alert.alert(
        target === 'avatar' ? 'Profile photo' : 'Cover photo',
        error instanceof Error ? error.message : 'Could not remove the photo.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleChoosePhoto = () => {
    const target = photoTarget;
    if (!target) return;
    setPhotoTarget(null);
    void pickAndUploadPhoto(target);
  };

  const hasTargetPhoto = photoTarget === 'avatar' ? Boolean(avatar.url || fallbackAvatarUrl) : Boolean(cover.url);

  return (
    <RenterScreen active="profile">
      <ProfileIdentityCard
        fullName={fullName}
        username={session.user.username}
        avatarUri={avatar.url}
        fallbackAvatarUrl={fallbackAvatarUrl}
        coverUrl={cover.url}
        coverBusy={coverBusy}
        avatarBusy={avatarBusy}
        onPressCoverPhoto={() => setPhotoTarget('cover')}
        onPressAvatar={() => setPhotoTarget('avatar')}
        onPressEditProfile={() => router.push(routes.renterProfileEdit)}
        badge={
          !loading ? (
            <StatusBadge
              text={error ? 'Status unavailable' : loading ? 'Checking…' : verified ? 'Active renter' : 'Not yet verified'}
              variant={verified ? 'success' : 'neutral'}
              dot
            />
          ) : undefined
        }
        infoItems={[
          { label: 'Account', value: 'Renter' },
          { label: 'Tenancy', value: loading ? 'Checking…' : error ? 'Unavailable' : verified ? 'Active' : 'None yet' },
        ]}
      />

      <View style={styles.section}>
        <SectionHeader title="Account & Security" />
        <View style={styles.panel}>
          <SettingRow icon="options-outline" label="Room Preferences" onPress={() => router.push(routes.preferences)} />
          <SettingRow icon="shield-checkmark-outline" label="Password & Security" onPress={() => router.push(routes.renterSetting('password'))} />
          <SettingRow icon="notifications-outline" label="Notification Preferences" onPress={() => router.push(routes.renterSetting('notifications'))} />
        </View>
      </View>

      {error ? <><Text accessibilityRole="alert">{error}</Text><OutlineButton label="Retry" onPress={reload} /></> : null}
      {!loading && verified && tenancy ? (
        <View style={styles.section}>
          <View style={styles.sectionHead}><SectionHeader title="Your tenancy" /><StatusBadge text={tenancy.status} variant="success" dot /></View>
          <View style={styles.panel}>
            <Text style={styles.tenancyName}>{tenancy.propertyName}</Text>
            <Text style={styles.tenancyUnit}>{tenancy.unitLabel} • {tenancy.address}</Text>
            <View style={styles.divider} />
            <DetailRow label="Lease period" value={tenancy.leaseEndsAt ? formatLeasePeriod(tenancy.leaseStartedAt, tenancy.leaseEndsAt) : formatLeasePeriod(tenancy.leaseStartedAt, tenancy.leaseStartedAt)} />
            <DetailRow label="Monthly rent" value={formatPeso(tenancy.monthlyRent)} />
            <DetailRow label="Security deposit" value={tenancy.depositHeld != null ? formatPeso(tenancy.depositHeld) : '—'} />
            <DetailRow label="Rent due" value={tenancy.rentDueDay ? `${ordinal(tenancy.rentDueDay)} of each month` : '—'} />
            <OutlineButton label="View lease agreement" icon="document-text-outline" onPress={() => router.push(routes.renterTenancy)} accessibilityLabel="View lease agreement" />
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title="Support & Information" />
        <View style={styles.panel}>
          <SettingRow icon="help-circle-outline" label="Help & Support" onPress={() => router.push(routes.renterSetting('help'))} />
          <SettingRow icon="shield-outline" label="Privacy Policy" onPress={() => router.push(routes.renterSetting('privacy'))} />
          <SettingRow icon="document-text-outline" label="Terms & Conditions" onPress={() => router.push(routes.renterSetting('terms'))} />
        </View>
      </View>

      <View style={styles.signOut}>
        <SignOutConfirmation />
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
        onChoose={handleChoosePhoto}
        onRemove={() => void handleRemovePhoto()}
        onClose={() => setPhotoTarget(null)}
      />
    </RenterScreen>
  );
}
