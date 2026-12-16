import { type ComponentProps, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { GlassIconButton } from '@/components/glass';
import { LandlordBottomBar } from '@/components/landlord/LandlordBottomBar';
import { ListingStatusBadge } from '@/components/landlord/ListingStatusBadge';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import {
  landlordPaymentDetails,
  landlordPropertyDetails,
  landlordPropertyForm,
  routes,
} from '@/routes';
import { useAuthSession } from '@/services/auth';
import { useAvatarUrl } from '@/services/avatar';
import {
  billStatus,
  canViewProperty,
  decideRentalRequest,
  outstandingOfBill,
  paidAmountOfBill,
  toPropertyViews,
  useLandlordData,
  useLandlordDataReady,
} from '@/services/landlordData';
import { listingPhotoPublicUrl } from '@/services/propertyMedia';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { formatDisplayDate } from '@/utils/date';
import { styles } from './LandlordDashboardScreen.styles';

type IconName = ComponentProps<typeof Ionicons>['name'];

const SHORTCUTS: {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  route: Href;
}[] = [
  {
    label: 'Record Payment',
    icon: 'cash-outline',
    route: routes.landlordPaymentNew,
  },
  {
    label: 'Create Bill',
    icon: 'receipt-outline',
    route: routes.landlordBills,
  },
  {
    label: 'Add Tenant',
    icon: 'person-add-outline',
    route: routes.landlordTenantNew,
  },
  {
    label: 'Requests',
    icon: 'mail-unread-outline',
    route: routes.landlordRequests,
  },
];

type AttentionItem = {
  key: string;
  icon: IconName;
  title: string;
  detail: string;
  actionLabel: string;
  route: Href;
};

export default function LandlordDashboardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuthSession();
  const avatar = useAvatarUrl(session?.user.id ?? null);
  const data = useLandlordData();
  const ready = useLandlordDataReady('properties');
  const financial = useLandlordDataReady();
  const tenantsReady = useLandlordDataReady('tenancies');
  const requestsReady = useLandlordDataReady('requests');
  const unread = data.notifications.filter(item => !item.read).length;
  const [decidingId, setDecidingId] = useState<string | null>(null);

  if (!session) return null;

  if (!ready) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading your rentals...</Text>
        </View>
        <LandlordBottomBar active="home" />
      </View>
    );
  }

  const displayName =
    session.user.username.trim() ||
    session.user.fullName.split(' ')[0] ||
    'BoardPoint user';

  const properties = toPropertyViews(data).filter((property) =>
    canViewProperty(property, session.user.id)
  );
  const propertyIds = new Set(properties.map((property) => property.id));
  const bills = data.bills.filter((bill) => propertyIds.has(bill.propertyId));
  const payments = data.payments.filter((payment) => propertyIds.has(payment.propertyId));
  const tenants = data.tenants.filter((tenant) => propertyIds.has(tenant.propertyId));

  const activeTenantCount = tenants.filter((tenant) => tenant.status === 'Active').length;
  const pendingRequests = data.requests.filter(
    (request) => request.status === 'Pending' && propertyIds.has(request.propertyId)
  );
  const draftStatements = data.statements.filter(
    (statement) => statement.status === 'draft' && propertyIds.has(statement.propertyId)
  );
  const listingConcerns = properties.filter(
    (property) =>
      property.listingStatus === 'Draft' || property.listingStatus === 'Inactive'
  );

  const totalRooms = properties.reduce((sum, property) => sum + property.totalRooms, 0);
  const occupiedRooms = properties.reduce(
    (sum, property) => sum + property.occupiedRooms,
    0
  );
  const occupancy = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
  const totalCapacity = properties.reduce(
    (sum, property) =>
      sum + property.rooms.reduce((roomSum, room) => roomSum + room.maxCapacity, 0),
    0
  );
  const chartMax = Math.max(
    1,
    ...properties.map((property) =>
      Math.max(property.occupiedRooms, property.availableRooms)
    )
  );

  const billById = new Map(bills.map((bill) => [bill.id, bill]));
  const rentCollected = payments.reduce((sum, payment) => {
    const kind = billById.get(payment.billId)?.kind ?? 'rent';
    return kind === 'rent' ? sum + payment.amount : sum;
  }, 0);

  const openBalances = bills
    .map((bill) => ({
      bill,
      remaining: outstandingOfBill(bill, paidAmountOfBill(data, bill.id)),
    }))
    .filter((entry) => entry.remaining > 0);
  const outstandingTotal = openBalances.reduce((sum, entry) => sum + entry.remaining, 0);
  const overdueBalances = openBalances.filter(
    (entry) => billStatus(entry.bill) === 'Overdue'
  );
  const overdueTotal = overdueBalances.reduce((sum, entry) => sum + entry.remaining, 0);

  const tenantNameById = new Map(
    tenants.map((tenant) => [tenant.id, tenant.fullName.trim() || 'Tenant'])
  );

  const recentPayments = [...payments]
    .sort(
      (a, b) =>
        b.paidAt.localeCompare(a.paidAt) || b.createdAt.localeCompare(a.createdAt)
    )
    .slice(0, 3);

  const attentionItems: AttentionItem[] = [];
  if (overdueBalances.length > 0) {
    attentionItems.push({
      key: 'overdue',
      icon: 'alert-circle-outline',
      title: `${overdueBalances.length} overdue ${
        overdueBalances.length === 1 ? 'bill' : 'bills'
      }`,
      detail: `${formatPeso(overdueTotal)} past due across your properties.`,
      actionLabel: 'View bills',
      route: routes.landlordBills,
    });
  } else if (openBalances.length > 0) {
    attentionItems.push({
      key: 'outstanding',
      icon: 'wallet-outline',
      title: `${openBalances.length} open ${
        openBalances.length === 1 ? 'bill' : 'bills'
      }`,
      detail: `${formatPeso(outstandingTotal)} still outstanding.`,
      actionLabel: 'View bills',
      route: routes.landlordBills,
    });
  }
  if (draftStatements.length > 0) {
    attentionItems.push({
      key: 'statements',
      icon: 'document-text-outline',
      title: `${draftStatements.length} draft ${
        draftStatements.length === 1 ? 'statement' : 'statements'
      }`,
      detail: 'Finalize tenant statements before billing this period.',
      actionLabel: 'Open statements',
      route: routes.landlordStatements,
    });
  }
  if (listingConcerns.length > 0) {
    attentionItems.push({
      key: 'listings',
      icon: 'home-outline',
      title: `${listingConcerns.length} listing${
        listingConcerns.length === 1 ? '' : 's'
      } need${listingConcerns.length === 1 ? 's' : ''} review`,
      detail: listingConcerns
        .slice(0, 2)
        .map((property) => `${property.name} (${property.listingStatus})`)
        .join(', '),
      actionLabel: 'Manage listings',
      route: routes.landlordProperties,
    });
  }

  const decideRequest = (requestId: string, decision: 'approve' | 'decline') => {
    setDecidingId(requestId);
    void decideRentalRequest(requestId, decision)
      .then(() => {
        if (decision === 'approve') {
          Alert.alert(
            'Request approved',
            'The tenancy was saved.'
          );
        }
      })
      .catch((error) => {
        const message =
          error instanceof Error ? error.message : 'Please try again.';
        Alert.alert('Could not decide request', message);
      })
      .finally(() => setDecidingId(null));
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 10,
            paddingBottom: Math.max(insets.bottom, 12) + 104,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.push(routes.landlordProfile)}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            style={styles.profileRow}
          >
            <ProfileAvatar
              name={session.user.fullName}
              uri={avatar.url}
              avatarUrl={null}
              size={44}
            />
            <View style={styles.profileCopy}>
              <Text style={styles.username} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.subtitle}>Manage your rentals today.</Text>
            </View>
          </Pressable>

          <GlassIconButton
            icon="notifications-outline"
            iconColor={colors.primary}
            badgeCount={unread}
            onPress={() => router.push(routes.landlordNotifications)}
            accessibilityLabel="Open notifications"
            size={44}
          />
        </View>

        <View style={styles.shortcutsRow}>
          {SHORTCUTS.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => router.push(item.route)}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={({ pressed }) => [
                styles.shortcutItem,
                pressed && styles.shortcutPressed,
              ]}
            >
              <View style={styles.shortcutCircle}>
                <Ionicons name={item.icon} size={21} color={colors.primary} />
              </View>
              <Text style={styles.shortcutLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>


        <View style={styles.section}>
          <SectionHeader title="Statistics" />
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Occupancy Capacity</Text>
              <Text style={styles.statValue}>{totalCapacity}</Text>
              <Text style={styles.statCaption}>Total bed spaces</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Occupied Spaces</Text>
              <Text style={styles.statValue}>{tenantsReady ? occupiedRooms : '—'}</Text>
              <Text style={styles.statCaption}>
                of {totalRooms} {totalRooms === 1 ? 'room' : 'rooms'}
              </Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Total Properties</Text>
              <Text style={styles.statValue}>{properties.length}</Text>
              <Text style={styles.statCaption}>
                {properties.length === 1 ? 'Listing' : 'Listings'} managed
              </Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Number of Tenants</Text>
              <Text style={styles.statValue}>{tenantsReady ? tenants.length : '—'}</Text>
              <Text style={styles.statCaption}>
                {tenantsReady ? activeTenantCount : '—'} active
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Overall Statistics" />
          <View style={styles.chartCard}>
            <View style={styles.chartLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, styles.occupiedDot]} />
                <Text style={styles.legendText}>Occupied</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, styles.availableDot]} />
                <Text style={styles.legendText}>Available</Text>
              </View>
            </View>
            {properties.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chartScroller}
              >
                {properties.map((property) => (
                  <View key={property.id} style={styles.chartGroup}>
                    <View style={styles.chartBars}>
                      <View
                        style={[
                          styles.chartBar,
                          styles.occupiedBar,
                          {
                            height:
                              property.occupiedRooms > 0
                                ? Math.max(8, (property.occupiedRooms / chartMax) * 88)
                                : 3,
                          },
                        ]}
                      />
                      <View
                        style={[
                          styles.chartBar,
                          styles.availableBar,
                          {
                            height:
                              property.availableRooms > 0
                                ? Math.max(8, (property.availableRooms / chartMax) * 88)
                                : 3,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.chartLabel} numberOfLines={1}>
                      {property.name}
                    </Text>
                    <Text style={styles.chartCounts}>
                      {tenantsReady ? property.occupiedRooms : '—'}/{property.totalRooms}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.emptyText}>
                Add a property with rooms to see occupancy statistics.
              </Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="My Properties"
            actionLabel="See all"
            onAction={() => router.push(routes.landlordProperties)}
          />
          {properties.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.propertyScroller}
            >
              {properties.map((property) => {
                const cover = listingPhotoPublicUrl(
                  property.photos[0] ?? property.imageUri
                );
                return (
                  <View key={property.id} style={styles.propertyCard}>
                    <View style={styles.propertyMedia}>
                      {cover ? (
                        <Image
                          source={{ uri: cover }}
                          style={styles.propertyImage}
                          contentFit="cover"
                          transition={180}
                        />
                      ) : (
                        <View
                          style={styles.propertyPlaceholder}
                          accessibilityLabel="Property photo placeholder"
                        >
                          <Ionicons
                            name="business-outline"
                            size={34}
                            color={colors.primary}
                          />
                          <Text style={styles.propertyPlaceholderText}>
                            No photo yet
                          </Text>
                        </View>
                      )}

                      <View style={styles.propertyStatus}>
                        <ListingStatusBadge status={property.listingStatus} moderation={property.moderationStatus} />
                      </View>

                      <Pressable
                        onPress={() => router.push(landlordPropertyForm(property.id))}
                        accessibilityRole="button"
                        accessibilityLabel={`Manage ${property.name}`}
                        style={({ pressed }) => [
                          styles.propertyManage,
                          pressed && styles.propertyManagePressed,
                        ]}
                      >
                        <Ionicons
                          name="create-outline"
                          size={13}
                          color={colors.onPrimary}
                        />
                        <Text style={styles.propertyManageText}>Manage</Text>
                      </Pressable>
                    </View>

                    <Pressable
                      onPress={() => router.push(landlordPropertyDetails(property.id))}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${property.name}`}
                      style={styles.propertyBody}
                    >
                      <Text style={styles.propertyName} numberOfLines={1}>
                        {property.name}
                      </Text>

                      <View style={styles.propertyLocationRow}>
                        <Ionicons
                          name="location-outline"
                          size={14}
                          color={colors.textSecondary}
                        />
                        <Text style={styles.propertyLocation} numberOfLines={1}>
                          {property.address || 'Address not set'}
                        </Text>
                      </View>

                      <View style={styles.propertyMetaRow}>
                        <View style={styles.propertyMetaPill}>
                          <Ionicons
                            name="grid-outline"
                            size={11}
                            color={colors.textSecondary}
                          />
                          <Text style={styles.propertyMetaText}>
                            {property.totalRooms} rooms
                          </Text>
                        </View>
                        <View style={styles.propertyMetaPill}>
                          <Ionicons
                            name="people-outline"
                            size={11}
                            color={colors.successText}
                          />
                          <Text style={styles.propertyMetaText}>
                            {tenantsReady ? property.occupiedRooms : '—'} occupied
                          </Text>
                        </View>
                        <View style={styles.propertyMetaPill}>
                          <Ionicons
                            name="key-outline"
                            size={11}
                            color={colors.infoText}
                          />
                          <Text style={styles.propertyMetaText}>
                            {tenantsReady ? property.availableRooms : '—'} available
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <View style={styles.propertyEmpty}>
              <View style={styles.propertyEmptyIcon}>
                <Ionicons name="business-outline" size={24} color={colors.primary} />
              </View>
              <View style={styles.propertyEmptyCopy}>
                <Text style={styles.propertyEmptyTitle}>No properties yet</Text>
                <Text style={styles.propertyEmptyText}>
                  Add your first property to start tracking rooms and tenants.
                </Text>
              </View>
              <OutlineButton
                label="Add Property"
                icon="add-outline"
                onPress={() => router.push(routes.landlordAddProperty)}
              />
            </View>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Rental Overview"
            actionLabel="View bills"
            onAction={() => router.push(routes.landlordBills)}
          />
          <View style={styles.overviewGrid}>
            <View style={styles.overviewCard}>
              <Text style={styles.overviewLabel}>Rent collected</Text>
              <Text style={styles.overviewValue}>{financial ? formatPeso(rentCollected) : '—'}</Text>
              <Text style={styles.overviewCaption}>Recorded payments</Text>
            </View>
            <View style={styles.overviewCard}>
              <Text style={styles.overviewLabel}>Outstanding</Text>
              <Text
                style={[
                  styles.overviewValue,
                  outstandingTotal > 0 && styles.overviewValueAlert,
                ]}
              >
                {financial ? formatPeso(outstandingTotal) : '—'}
              </Text>
              <Text style={styles.overviewCaption}>
                {financial ? `${openBalances.length} open ${openBalances.length === 1 ? 'bill' : 'bills'}` : 'Balance unavailable'}
              </Text>
            </View>
            <View style={styles.overviewCard}>
              <Text style={styles.overviewLabel}>Active tenants</Text>
              <Text style={styles.overviewValue}>{tenantsReady ? activeTenantCount : '—'}</Text>
              <Text style={styles.overviewCaption}>
                {tenantsReady ? tenants.length : '—'} tenant {tenants.length === 1 ? 'record' : 'records'}
              </Text>
            </View>
            <View style={styles.overviewCard}>
              <Text style={styles.overviewLabel}>Occupancy</Text>
              <Text style={styles.overviewValue}>{tenantsReady && totalRooms ? `${occupancy}%` : '—'}</Text>
              <Text style={styles.overviewCaption}>
                {tenantsReady ? occupiedRooms : '—'} of {totalRooms} rooms occupied
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Needs Attention" />
          {!requestsReady && !financial ? null : attentionItems.length > 0 || pendingRequests.length > 0 ? (
            <View style={styles.list}>
              {pendingRequests.slice(0, 3).map((request) => (
                <View key={request.id} style={styles.requestCard}>
                  <View style={styles.requestHeader}>
                    <View style={styles.attentionIcon}>
                      <Ionicons
                        name="mail-unread-outline"
                        size={18}
                        color={colors.primary}
                      />
                    </View>
                    <View style={styles.attentionBody}>
                      <Text style={styles.attentionTitle} numberOfLines={1}>
                        {request.renterName}
                      </Text>
                      <Text style={styles.attentionDetail} numberOfLines={2}>
                        Pending rental application · awaiting your decision.
                      </Text>
                    </View>
                    <Text style={styles.requestRent}>
                      {formatPeso(request.monthlyRent)}/mo
                    </Text>
                  </View>
                  <View style={styles.requestActions}>
                    <Pressable
                      onPress={() => decideRequest(request.id, 'approve')}
                      disabled={decidingId === request.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Approve ${request.renterName}'s request`}
                      style={({ pressed }) => [
                        styles.requestAction,
                        styles.requestApprove,
                        (pressed || decidingId === request.id) &&
                          styles.requestActionPressed,
                      ]}
                    >
                      <Text style={styles.requestApproveText}>
                        {decidingId === request.id ? 'Working...' : 'Approve'}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => decideRequest(request.id, 'decline')}
                      disabled={decidingId === request.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Decline ${request.renterName}'s request`}
                      style={({ pressed }) => [
                        styles.requestAction,
                        styles.requestDecline,
                        (pressed || decidingId === request.id) &&
                          styles.requestActionPressed,
                      ]}
                    >
                      <Text style={styles.requestDeclineText}>Decline</Text>
                    </Pressable>
                  </View>
                </View>
              ))}

              {attentionItems.map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => router.push(item.route)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}. ${item.actionLabel}`}
                  style={({ pressed }) => [
                    styles.attentionRow,
                    pressed && styles.attentionRowPressed,
                  ]}
                >
                  <View style={styles.attentionIcon}>
                    <Ionicons name={item.icon} size={18} color={colors.primary} />
                  </View>
                  <View style={styles.attentionBody}>
                    <Text style={styles.attentionTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.attentionDetail} numberOfLines={2}>
                      {item.detail}
                    </Text>
                  </View>
                  <View style={styles.attentionAction}>
                    <Text style={styles.attentionActionText}>{item.actionLabel}</Text>
                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color={colors.primary}
                    />
                  </View>
                </Pressable>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No outstanding tasks.</Text>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Recent Transactions"
            actionLabel="View all"
            onAction={() => router.push(routes.landlordPayments)}
          />
          {!financial ? null : recentPayments.length > 0 ? (
            <View style={styles.list}>
              {recentPayments.map((payment) => (
                <Pressable
                  key={payment.id}
                  onPress={() => router.push(landlordPaymentDetails(payment.billId))}
                  accessibilityRole="button"
                  accessibilityLabel={`Payment from ${
                    tenantNameById.get(payment.tenantId) ?? 'Tenant'
                  }, ${formatPeso(payment.amount)}`}
                  style={({ pressed }) => [
                    styles.transactionRow,
                    pressed && styles.transactionRowPressed,
                  ]}
                >
                  <View style={styles.transactionIcon}>
                    <Ionicons name="cash-outline" size={17} color={colors.primary} />
                  </View>
                  <View style={styles.transactionBody}>
                    <Text style={styles.transactionName} numberOfLines={1}>
                      {tenantNameById.get(payment.tenantId) ?? 'Tenant'}
                    </Text>
                    <Text style={styles.transactionMeta} numberOfLines={1}>
                      {formatDisplayDate(payment.paidAt)} · {payment.method}
                    </Text>
                  </View>
                  <View style={styles.transactionRight}>
                    <Text style={styles.transactionAmount}>
                      +{formatPeso(payment.amount)}
                    </Text>
                    <Text style={styles.transactionStatus}>
                      {payment.reference ? 'Ref recorded' : 'Recorded'}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No recent transactions.</Text>
          )}
          <View style={styles.viewAllTransactions}>
            <OutlineButton
              label="View all transactions"
              icon="search-outline"
              onPress={() => router.push(routes.landlordPayments)}
            />
          </View>
        </View>
      </ScrollView>

      <LandlordBottomBar active="home" />
    </View>
  );
}
