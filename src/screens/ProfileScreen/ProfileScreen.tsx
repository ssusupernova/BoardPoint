import { Text, View } from 'react-native';
import { usePhotoManager } from '@/components/common/PhotoManagerModal/PhotoManagerModal';
import { ProfileIdentityCard } from '@/components/common/ProfileIdentityCard/ProfileIdentityCard';
import { SignOutConfirmation } from '@/components/common/SignOutConfirmation/SignOutConfirmation';
import { RenterScreen } from '@/components/navigation/RenterScreen/RenterScreen';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import { StatusBadge } from '@/components/renter/StatusBadge/StatusBadge';
import { DetailRow } from '@/components/renter/settings/DetailRow/DetailRow';
import { SettingRow } from '@/components/renter/settings/SettingRow/SettingRow';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { fetchRenterIdentity, useAuthSession } from '@/services/auth';
import { useCallback, useState } from 'react';
import { useRenterBillingState } from '@/services/renterBilling';
import { formatPeso } from '@/utils/currency';
import { formatDisplayDate, MONTH_ABBRS, parseISODate } from '@/utils/date';
import { statusVariant } from '@/utils/status';
import { useFocusEffect, useRouter } from 'expo-router';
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
  const { avatar, cover, open, modal } = usePhotoManager(session?.user.id ?? null);
  const { tenancy, loading, error, reload } = useRenterBillingState(true);
  const id = session?.user.id;
  const [identity, setIdentity] = useState<Awaited<ReturnType<typeof fetchRenterIdentity>> | null>();
  useFocusEffect(useCallback(() => {
    if (!id) return;
    let focused = true;
    const refresh = () => fetchRenterIdentity(id).then(
      value => { if (focused) setIdentity(value); },
      () => { if (focused) setIdentity(null); },
    );
    void refresh();
    const timer = setInterval(refresh, 30000);
    return () => { focused = false; clearInterval(timer); };
  }, [id]));

  if (!session) return null;
  const current = identity?.id === session.user.id ? identity : undefined;
  const fullName = current?.profile?.full_name ?? session.user.fullName;
  const reserved = tenancy?.status === 'Reserved';
  const fallbackAvatarUrl = (session.user as { avatarUrl?: string | null }).avatarUrl ?? null;

  return (
    <RenterScreen active="profile">
      <ProfileIdentityCard
        fullName={fullName}
        username={current?.profile?.username ?? session.user.username}
        avatarUri={avatar.url}
        fallbackAvatarUrl={fallbackAvatarUrl}
        coverUrl={cover.url}
        onPressCoverPhoto={() => open('cover')}
        onPressAvatar={() => open('avatar')}
        onPressEditProfile={() => router.push(routes.renterProfileEdit)}
        badge={
            <StatusBadge
              text={identity === null ? 'Email status unavailable' : !current ? 'Checking…' : current.emailVerified ? 'Email verified' : 'Email not verified'}
              variant={current?.emailVerified ? 'success' : 'neutral'}
              dot
            />
        }
        infoItems={[
          { label: 'Account', value: 'Renter' },
          { label: 'Tenancy', value: loading ? 'Checking…' : error ? 'Unavailable' : tenancy?.status ?? 'None yet' },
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
      {!loading && tenancy ? (
        <View style={styles.section}>
          <View style={styles.sectionHead}><SectionHeader title="Your tenancy" /><StatusBadge text={tenancy.status} variant={statusVariant(tenancy.status)} dot /></View>
          <View style={styles.panel}>
            <Text style={styles.tenancyName}>{tenancy.propertyName}</Text>
            <Text style={styles.tenancyUnit}>{tenancy.unitLabel} • {tenancy.address}</Text>
            <View style={styles.divider} />
            {reserved ? (
              <DetailRow label="Move-in date" value={formatDisplayDate(tenancy.leaseStartedAt)} />
            ) : <DetailRow label="Lease period" value={tenancy.leaseEndsAt ? formatLeasePeriod(tenancy.leaseStartedAt, tenancy.leaseEndsAt) : `${tenancy.leaseStartedAt} – Open-ended`} />}
            <DetailRow label="Occupants" value={String(tenancy.occupantCount)} />
            <DetailRow label="Monthly rent" value={formatPeso(tenancy.monthlyRent)} />
            {reserved ? <OutlineButton label="View reservation" onPress={() => router.push(routes.renterTenancy)} /> : <>
            <DetailRow label="Security deposit" value={tenancy.depositHeld != null ? formatPeso(tenancy.depositHeld) : '—'} />
            <DetailRow label="Rent due" value={tenancy.rentDueDay ? `${ordinal(tenancy.rentDueDay)} of each month` : '—'} />
            <OutlineButton label="View lease agreement" icon="document-text-outline" onPress={() => router.push(routes.renterTenancy)} accessibilityLabel="View lease agreement" />
            </>}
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

      {modal}
    </RenterScreen>
  );
}
