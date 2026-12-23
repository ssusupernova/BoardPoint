import { useState } from 'react';
import { tabClearance } from '@/components/navigation/FloatingBottomNavigation/FloatingBottomNavigation.styles';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CompactSelectField } from '@/components/common/CompactSelectField/CompactSelectField';
import { useAuthSession } from '@/services/auth';
import {
  TENANT_STATUS_FILTERS,
  canViewProperty,
  toTenantViews,
  useLandlordData,
  useLandlordDataReady,
  type TenantStatusFilter,
  type TenantView,
} from '@/services/landlordData';
import {
  landlordTenantForm,
  landlordTenantProfile,
  routes,
} from '@/routes';
import { TenantStatusBadge } from '@/components/landlord/tenant/TenantStatusBadge';
import { formatPeso } from '@/utils/currency';
import { formatShortDate } from '@/utils/date';
import { LANDLORD_THEME, styles } from '@/styles/landlord/styles';
import { tenantDirectoryStyles as st } from './TenantDirectoryScreen.styles';

type BalanceFilter = 'all' | 'owed' | 'settled';

const BALANCE_FILTERS: { key: BalanceFilter; label: string }[] = [
  { key: 'all', label: 'Any balance' },
  { key: 'owed', label: 'With balance' },
  { key: 'settled', label: 'Settled' },
];

export default function TenantDirectoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuthSession();
  const landlordId = session?.user?.id;
  const params = useLocalSearchParams<{ propertyId?: string }>();
  const presetPropertyId = Array.isArray(params.propertyId)
    ? params.propertyId[0]
    : params.propertyId;

  const ready = useLandlordDataReady('tenancies');
  const financial = useLandlordDataReady('rent');
  const data = useLandlordData();

  const [query, setQuery] = useState('');
  const [propertyFilter, setPropertyFilter] = useState(presetPropertyId ?? 'all');
  const [roomFilter, setRoomFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<TenantStatusFilter>('All');
  const [balanceFilter, setBalanceFilter] = useState<BalanceFilter>('all');

  const properties = data.properties.filter((property) =>
    canViewProperty(property, landlordId)
  );
  const allTenants = toTenantViews(data).filter((tenant) =>
    properties.some((property) => property.id === tenant.propertyId)
  );

  const roomOptions = properties
    .filter((property) => propertyFilter === 'all' || property.id === propertyFilter)
    .flatMap((property) =>
      property.rooms.map((room) => ({
        id: room.id,
        label: `${property.name} · ${room.label}`,
      }))
    );

  const filtered = allTenants.filter((tenant) => {
    if (propertyFilter !== 'all' && tenant.propertyId !== propertyFilter) return false;
    if (roomFilter !== 'all' && tenant.roomId !== roomFilter) return false;
    if (statusFilter !== 'All' && tenant.status !== statusFilter) return false;
    if (financial && balanceFilter === 'owed' && tenant.outstandingBalance <= 0) return false;
    if (financial && balanceFilter === 'settled' && tenant.outstandingBalance > 0) return false;
    if (!query.trim()) return true;
    return tenant.fullName.toLowerCase().includes(query.trim().toLowerCase());
  });

  const activeCount = allTenants.filter((t) => t.status === 'Active').length;
  const reservedCount = allTenants.filter((t) => t.status === 'Reserved').length;
  const requestsReady = useLandlordDataReady('requests');
  const inquiryCount = data.requests.filter(q => q.status === 'Pending' && properties.some(p => p.id === q.propertyId)).length;
  const outstandingTotal = allTenants
    .filter((t) => t.status === 'Active')
    .reduce((sum, t) => sum + t.outstandingBalance, 0);

  const renderCard = (tenant: TenantView) => {
    const roomText = tenant.roomLabel
      ? `${tenant.propertyName} · ${tenant.roomLabel}`
      : `${tenant.propertyName} · No room assigned`;
    return (
      <Pressable
        key={tenant.id}
        onPress={() => router.push(landlordTenantProfile(tenant.id))}
        style={({ pressed }) => [st.card, pressed && st.cardPressed]}
        accessibilityRole="button"
        accessibilityLabel={`${tenant.fullName}, ${tenant.status}, ${roomText}`}
      >
        {tenant.photoUri ? (
          <Image
            source={{ uri: tenant.photoUri }}
            style={st.avatar}
            contentFit="cover"
            transition={150}
          />
        ) : (
          <View style={[st.avatar, st.avatarPlaceholder]}>
            <Text style={st.avatarInitials}>{tenant.initials}</Text>
          </View>
        )}
        <View style={st.cardBody}>
          <View style={st.cardTopRow}>
            <Text style={st.cardTitle} numberOfLines={1}>
              {tenant.fullName}
            </Text>
            <TenantStatusBadge status={tenant.status} />
          </View>
          <Text style={st.cardSubtitle} numberOfLines={1}>
            {roomText}
          </Text>
          <View style={st.cardMetaRow}>
            {tenant.monthlyRent > 0 ? (
              <Text style={st.cardRent}>{formatPeso(tenant.monthlyRent)}/mo</Text>
            ) : null}
            {tenant.status === 'Active' && tenant.nextDueDate ? (
              <View style={st.duePill}>
                <Ionicons name="calendar-outline" size={11} color={LANDLORD_THEME.badgeBlueText} />
                <Text style={st.duePillText}>Due {formatShortDate(tenant.nextDueDate)}</Text>
              </View>
            ) : null}
            {financial && tenant.outstandingBalance > 0 ? (
              <View style={st.balancePill}>
                <Text style={st.balancePillText}>
                  {formatPeso(tenant.outstandingBalance)} due
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 16,
            paddingBottom: tabClearance(insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.inner}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.logoIconContainer}>
              <Ionicons name="people" size={22} color={LANDLORD_THEME.onPrimary} />
            </View>
            <View style={st.headerTextCol}>
              <Text style={styles.brandTitle}>Tenants</Text>
              <Text style={styles.brandSubtitle}>PROSPECTS, TENANTS & HISTORY</Text>
            </View>
          </View>

          {!ready ? (
            <View style={st.loadingBox}>
              <ActivityIndicator size="large" color={LANDLORD_THEME.primary} />
              <Text style={st.loadingText}>Loading tenants…</Text>
            </View>
          ) : (
            <>
              {/* Stats */}
              <View style={st.statsRow}>
                <View style={st.statBox}>
                  <Text style={st.statValue}>{activeCount}</Text>
                  <Text style={st.statLabel}>Active</Text>
                </View>
                <View style={st.statBox}>
                  <Text style={st.statValue}>{reservedCount}</Text>
                  <Text style={st.statLabel}>Reserved</Text>
                </View>
                <Pressable style={st.statBox} accessibilityRole="button" accessibilityLabel="Rental requests" onPress={() => router.push(routes.landlordRequests)}>
                  <Text style={st.statValue}>{requestsReady ? inquiryCount : '—'}</Text>
                  <Text style={st.statLabel}>Requests</Text>
                </Pressable>
                <View style={st.statBox}>
                  <Text style={[st.statValue, outstandingTotal > 0 && st.statValueAlert]}>
                    {financial ? formatPeso(outstandingTotal) : '—'}
                  </Text>
                  <Text style={st.statLabel}>Outstanding</Text>
                </View>
              </View>

              {/* Search */}
              <View style={st.searchBar}>
                <Ionicons name="search-outline" size={17} color={LANDLORD_THEME.textMuted} />
                <TextInput
                  style={st.searchInput}
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search by tenant name"
                  placeholderTextColor={LANDLORD_THEME.textMuted}
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="search"
                  accessibilityLabel="Search tenants by name"
                />
                {query.length > 0 ? (
                  <Pressable
                    onPress={() => setQuery('')}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                  >
                    <Ionicons name="close-circle" size={17} color={LANDLORD_THEME.textMuted} />
                  </Pressable>
                ) : null}
              </View>

              {/* Compact dropdown filters */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
                <CompactSelectField
                  label="Property"
                  value={propertyFilter}
                  options={[
                    { label: 'All properties', value: 'all' },
                    ...properties.map((p) => ({ label: p.name, value: p.id })),
                  ]}
                  onSelect={(value) => {
                    setPropertyFilter(value);
                    setRoomFilter('all');
                  }}
                />
                <CompactSelectField
                  label="Room"
                  value={roomFilter}
                  options={[
                    { label: 'Any room', value: 'all' },
                    ...roomOptions.map((r) => ({ label: r.label, value: r.id })),
                  ]}
                  onSelect={setRoomFilter}
                />
                <CompactSelectField
                  label="Tenancy status"
                  value={statusFilter}
                  options={TENANT_STATUS_FILTERS.map((s) => ({ label: s, value: s }))}
                  onSelect={(value) => setStatusFilter(value as TenantStatusFilter)}
                />
                <CompactSelectField
                  label="Balance"
                  disabled={!financial}
                  value={balanceFilter}
                  options={BALANCE_FILTERS.map((b) => ({ label: b.label, value: b.key }))}
                  onSelect={(value) => setBalanceFilter(value as BalanceFilter)}
                />
              </View>

              {/* List */}
              {filtered.length === 0 ? (
                <View style={st.emptyCard}>
                  <Ionicons name="people-outline" size={26} color={LANDLORD_THEME.primaryDark} />
                  <Text style={st.emptyTitle}>
                    {allTenants.length === 0 ? 'No tenants yet' : 'No matching tenants'}
                  </Text>
                  <Text style={st.emptyBody}>
                    {allTenants.length === 0
                      ? 'Reserve a room or add an active tenant to start tracking tenancies.'
                      : 'Try different filters or clear the search.'}
                  </Text>
                  {allTenants.length === 0 ? (
                    <Pressable
                      onPress={() => router.push(landlordTenantForm())}
                      style={({ pressed }) => [st.emptyButton, pressed && st.emptyButtonPressed]}
                      accessibilityRole="button"
                      accessibilityLabel="Add your first tenant"
                    >
                      <Ionicons name="add" size={16} color={LANDLORD_THEME.onPrimary} />
                      <Text style={st.emptyButtonText}>Add Tenant</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : (
                <>
                  {filtered.map(renderCard)}
                  <Pressable
                    onPress={() => router.push(landlordTenantForm())}
                    style={({ pressed }) => [
                      st.emptyButton,
                      { alignSelf: 'stretch', justifyContent: 'center', marginTop: 12 },
                      pressed && st.emptyButtonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Add tenant"
                  >
                    <Ionicons name="add" size={16} color={LANDLORD_THEME.onPrimary} />
                    <Text style={st.emptyButtonText}>Add Tenant</Text>
                  </Pressable>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
