import { useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { RenterScreen } from '@/components/navigation/RenterScreen/RenterScreen';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import { StatusBadge } from '@/components/renter/StatusBadge/StatusBadge';
import { DetailRow } from '@/components/renter/settings/DetailRow/DetailRow';
import { SettingRow } from '@/components/renter/settings/SettingRow/SettingRow';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { authService, useAuthSession } from '@/services/auth';
import { removeCover, uploadCover, useAvatarUrl, useCoverUrl } from '@/services/avatar';
import { useRenterBillingState } from '@/services/renterBilling';
import { colors } from '@/theme';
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
  const { tenancy, loading } = useRenterBillingState();
  const [signingOut, setSigningOut] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);

  if (!session) return null;
  const fullName = session.user.fullName;
  const verified = tenancy !== null;

  const handleSignOut = async () => { setSigningOut(true); try { await authService.signOut(); } finally { setSigningOut(false); } };

  const pickAndUploadCover = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert('Photo access needed', 'Allow photo access to choose a cover photo.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.8, base64: true });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.base64) { Alert.alert('Could not read image', 'Please choose another image.'); return; }
    setCoverBusy(true);
    try { await uploadCover({ base64: asset.base64, mimeType: asset.mimeType }); }
    catch (e) { Alert.alert('Cover photo', e instanceof Error ? e.message : 'Could not update cover photo.'); }
    finally { setCoverBusy(false); }
  };

  const handleCoverPress = () => {
    const actions: { text: string; onPress?: () => void; style?: 'cancel' | 'destructive' }[] = [
      { text: cover.url ? 'Replace photo' : 'Choose photo', onPress: () => void pickAndUploadCover() },
    ];
    if (cover.url) actions.push({ text: 'Remove photo', style: 'destructive', onPress: () => { setCoverBusy(true); void removeCover().catch((e) => Alert.alert('Cover photo', e instanceof Error ? e.message : 'Could not remove cover photo.')).finally(() => setCoverBusy(false)); } });
    actions.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Cover photo', 'Choose a landscape photo for your profile background.', actions);
  };

  return (
    <RenterScreen active="profile">
      <View style={styles.identityCard}>
        <View style={styles.cover}>
          {cover.url ? (
            <Image source={{ uri: cover.url }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <LinearGradient colors={['#BF7E46', '#9A5E30', '#6B4326']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.coverGradient}>
              <Ionicons name="home" size={120} color="rgba(255, 253, 249, 0.08)" style={styles.coverWatermark} />
            </LinearGradient>
          )}
          <Pressable onPress={handleCoverPress} disabled={coverBusy} accessibilityRole="button" accessibilityLabel="Change cover photo" style={({ pressed }) => [styles.coverCamera, pressed && styles.controlPressed]}>
            <Ionicons name={coverBusy ? 'time-outline' : 'camera-outline'} size={16} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.avatarRow}>
          <View style={styles.avatarWrap}>
            <ProfileAvatar name={fullName} uri={avatar.url} avatarUrl={(session.user as { avatarUrl?: string | null }).avatarUrl ?? null} size={84} />
            <Pressable onPress={() => router.push(routes.renterProfileEdit)} accessibilityRole="button" accessibilityLabel="Change profile photo" style={({ pressed }) => [styles.avatarCamera, pressed && styles.controlPressed]}>
              <Ionicons name="camera" size={14} color={colors.ivory} />
            </Pressable>
          </View>
        </View>

        <View style={styles.identityBody}>
          <Text style={styles.name}>{fullName}</Text>
          <Text style={styles.username}>@{session.user.username}</Text>
          {!loading ? (<View style={styles.verifyBadge}><StatusBadge text={verified ? 'Active renter' : 'Not yet verified'} variant={verified ? 'success' : 'neutral'} dot /></View>) : null}
          <View style={styles.editWrap}>
            <OutlineButton label="Edit Profile" icon="create-outline" onPress={() => router.push(routes.renterProfileEdit)} accessibilityLabel="Edit profile" />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Settings" />
        <View style={styles.panel}>
          <SettingRow icon="person-outline" label="Personal Details" onPress={() => router.push(routes.renterProfileEdit)} />
          <SettingRow icon="options-outline" label="Room Preferences" onPress={() => router.push(routes.preferences)} />
          <SettingRow icon="shield-checkmark-outline" label="Password & Security" onPress={() => router.push(routes.renterSetting('password'))} />
          <SettingRow icon="notifications-outline" label="Notification Preferences" onPress={() => router.push(routes.renterSetting('notifications'))} />
        </View>
      </View>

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
        <SectionHeader title="Support" />
        <View style={styles.panel}>
          <SettingRow icon="help-circle-outline" label="Help & Support" onPress={() => router.push(routes.renterSetting('help'))} />
        </View>
      </View>

      <View style={styles.signOut}>
        <OutlineButton label={signingOut ? 'Signing out...' : 'Sign out'} icon="log-out-outline" onPress={() => void handleSignOut()} disabled={signingOut} accessibilityLabel="Sign out of your BoardPoint account" />
      </View>
    </RenterScreen>
  );
}
