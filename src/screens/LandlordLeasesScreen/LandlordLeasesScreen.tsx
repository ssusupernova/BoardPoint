import { BackButton } from '@/components/common/BackButton/BackButton';
import { landlordTenantForm, landlordTenantProfile } from '@/routes';
import {
  toTenantViews,
  sendTenantMessage,
  useLandlordData,
  useLandlordDataReady,
  type TenantView,
} from '@/services/landlordData';
import { formatPeso } from '@/utils/currency';
import { formatDisplayDate } from '@/utils/date';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alert } from '@/utils/alert';
import {
  LANDLORD_THEME,
  leaseStyles,
  styles,
} from './LandlordLeasesScreen.styles';

type LeaseFilter = 'All' | 'Renewal' | 'Active';

export default function LandlordLeasesScreen() {
  const insets = useSafeAreaInsets();
  const { tenantId } = useLocalSearchParams<{ tenantId?: string }>();
  const router = useRouter();
  const data = useLandlordData();

  const tenants = useMemo(() => toTenantViews(data), [data]);
  const [filter, setFilter] = useState<LeaseFilter>('All');

  const filtered = tenants.filter((item) => {
    if (filter === 'All') return true;
    return item.leaseStatus === filter;
  });

  const renewals = tenants.filter((t) => t.leaseStatus === 'Renewal');
  const renewalNames = renewals.slice(0, 2).map((t) => t.fullName).join(' and ');

  const handleReminder = (tenant: TenantView) => {
    Alert.alert(
      'Send Lease Reminder',
      `Send a renewal notification to ${tenant.fullName} (${tenant.propertyName} · ${tenant.roomLabel})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Reminder',
          onPress: () => {
            void sendTenantMessage(tenant.id, `Your lease at ${tenant.propertyName} ends ${formatDisplayDate(tenant.leaseEnd ?? '')}. Please contact me about renewal.`)
              .then(() => Alert.alert('Lease reminder saved', 'The reminder was recorded in the tenancy messages.'))
              .catch(error => Alert.alert('Reminder not saved', error.message));
          },
        },
      ]
    );
  };

  const leaseNote = (tenant: TenantView) => {
    if (!tenant.leaseEnd) return 'No lease dates on record';
    return tenant.leaseStatus === 'Renewal'
      ? `Renewal due ${formatDisplayDate(tenant.leaseEnd)}`
      : `Lease ends ${formatDisplayDate(tenant.leaseEnd)}`;
  };

  const ready = useLandlordDataReady('tenancies');
  if (!ready) return <View style={[styles.root,{paddingTop:insets.top+16,paddingHorizontal:16}]}><BackButton fallback="/landlord/tenants" /><Text>Loading leases…</Text></View>;
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          {/* Header */}
          <View style={styles.headerRow}>
            <BackButton fallback="/landlord/tenants" />
            <View style={styles.headerTextCol}>
              <Text style={styles.brandTitle}>Leases & Contracts</Text>
              <Text style={styles.brandSubtitle}>TENANCY AGREEMENTS & RENEWALS</Text>
            </View>
          </View>

          {/* Overview Card */}
          <View style={styles.greetingCard}>
            <Text style={styles.greetingTitle}>
              {renewals.length} {renewals.length === 1 ? 'Renewal' : 'Renewals'} Pending
            </Text>
            <Text style={styles.greetingSubtitle}>
              {tenants.length === 0
                ? 'Tenants and their lease terms appear here once you add them to a room.'
                : renewals.length > 0
                  ? `Lease agreements for ${renewalNames}${renewals.length > 2 ? ` and ${renewals.length - 2} more` : ''} expire within the next 60 days.`
                  : 'Every recorded lease term is current — nothing expires in the next 60 days.'}
            </Text>
            <View style={leaseStyles.statsRow}>
              <View style={styles.pillPeach}>
                <Text style={styles.pillPeachText}>
                  {renewals.length} Expiring Soon
                </Text>
              </View>
              <View style={styles.pillBlue}>
                <Text style={styles.pillBlueText}>{tenants.length} Active Leases</Text>
              </View>
            </View>
          </View>

          {/* Add New Tenant */}
          <View style={leaseStyles.addCard}>
            <View style={leaseStyles.addIconWrap}>
              <Ionicons
                name="person-add-outline"
                size={20}
                color={LANDLORD_THEME.onPrimary}
              />
            </View>
            <View style={leaseStyles.addCardBody}>
              <Text style={leaseStyles.addCardTitle}>Add New Tenant</Text>
              <Text style={leaseStyles.addCardText}>
                Start an inquiry, reserve a room, or add a tenant directly to
                a room.
              </Text>
            </View>
            <Pressable
              onPress={() => router.push(landlordTenantForm())}
              accessibilityRole="button"
              accessibilityLabel="Add new tenant"
              style={({ pressed }) => [
                leaseStyles.addButton,
                pressed && leaseStyles.addButtonPressed,
              ]}
            >
              <Text style={leaseStyles.addButtonText}>Add Tenant</Text>
            </Pressable>
          </View>

          {/* Filters */}
          <View style={leaseStyles.filtersRow}>
            {(['All', 'Renewal', 'Active'] as LeaseFilter[]).map((f) => {
              const isSelected = filter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[
                    leaseStyles.filterChip,
                    !isSelected && leaseStyles.filterChipInactive,
                  ]}
                >
                  <Text
                    style={[
                      leaseStyles.filterChipText,
                      !isSelected && leaseStyles.filterChipTextInactive,
                    ]}
                  >
                    {f}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Leases List */}
          <View style={leaseStyles.listContainer}>
            {filtered.length === 0 ? (
              <Text style={leaseStyles.emptyList}>No lease records in this view.</Text>
            ) : null}

            {filtered.map((lease) => (
              <View key={lease.id} style={[styles.cardItem, lease.id === tenantId && styles.cardItemHighlighted]}>
              <Pressable
                onPress={() => router.push(landlordTenantProfile(lease.id))}
                accessibilityRole="button"
                accessibilityLabel={`Open tenant profile for ${lease.fullName}`}
                style={({ pressed }) => pressed && { opacity: 0.9 }}
              >
                <View style={styles.cardItemTopRow}>
                  <Text style={styles.itemTitle}>{lease.fullName}</Text>
                  <View
                    style={
                      lease.leaseStatus === 'Renewal'
                        ? styles.itemBadgePeach
                        : styles.itemBadgeBlue
                    }
                  >
                    <Text
                      style={
                        lease.leaseStatus === 'Renewal'
                          ? styles.itemBadgePeachText
                          : styles.itemBadgeBlueText
                      }
                    >
                      {lease.leaseStatus}
                    </Text>
                  </View>
                </View>

                <Text style={leaseStyles.propertyRoomTitle}>
                  {lease.propertyName} · {lease.roomLabel}
                </Text>
                <Text style={styles.itemSubtext}>
                  {lease.leaseStart && lease.leaseEnd
                    ? `Term: ${formatDisplayDate(lease.leaseStart)} – ${formatDisplayDate(lease.leaseEnd)}`
                    : 'Term: not recorded'}
                </Text>
                <Text style={styles.itemSubtext}>
                  Rent: {formatPeso(lease.monthlyRent)}/month
                </Text>

              </Pressable>
                <View style={leaseStyles.leaseFooter}>
                  <Text style={styles.itemTimestamp}>{leaseNote(lease)}</Text>
                  {lease.leaseStatus === 'Renewal' && (
                    <Pressable
                      onPress={() => handleReminder(lease)}
                      style={({ pressed }) => [
                        leaseStyles.actionButton,
                        pressed && leaseStyles.actionButtonPressed,
                      ]}
                    >
                      <Text style={leaseStyles.actionButtonText}>Remind</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

    </View>
  );
}
