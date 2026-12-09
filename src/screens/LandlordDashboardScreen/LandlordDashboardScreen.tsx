import { useMemo, useState, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { GlassIconButton, GlassSearchBar } from '@/components/glass';
import { LandlordBottomBar } from '@/components/landlord/LandlordBottomBar';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import { StatusBadge } from '@/components/renter/StatusBadge/StatusBadge';
import { PrimaryButton } from '@/components/ui/PrimaryButton/PrimaryButton';
import {
  landlordPaymentDetails,
  landlordPropertyDetails,
  landlordPropertyForm,
  landlordTenantForm,
  routes,
} from '@/routes';
import { useAuthSession } from '@/services/auth';
import {
  toPropertyViews,
  useLandlordData,
  useLandlordDataReady,
  useLandlordSummary,
} from '@/services/landlordData';
import { listingPhotoPublicUrl } from '@/services/propertyMedia';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { formatDisplayDate, formatShortDate } from '@/utils/date';
import { statusVariant } from '@/utils/status';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { styles } from './LandlordDashboardScreen.styles';

const SHORTCUTS: {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  route: Href;
}[] = [
  { label: 'Record Payment', icon: 'cash-outline', route: routes.landlordPaymentNew as Href },
  { label: 'Create Bill', icon: 'document-text-outline', route: routes.landlordStatements as Href },
  { label: 'Add Tenant', icon: 'person-add-outline', route: landlordTenantForm() as Href },
  { label: 'Add Property', icon: 'business-outline', route: landlordPropertyForm() as Href },
];

export default function LandlordDashboardScreen() {
  const router = useRouter();
  const { session } = useAuthSession();
  const data = useLandlordData();
  const summary = useLandlordSummary();
  const ready = useLandlordDataReady();
  const [searchQuery, setSearchQuery] = useState('');

  const properties = useMemo(
    () => toPropertyViews(data).sort((a, b) => b.totalRooms - a.totalRooms || a.name.localeCompare(b.name)),
    [data],
  );

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return properties;
    return properties.filter((p) =>
      [p.name, p.address, p.city, p.barangay].filter(Boolean).some((f) => f.toLowerCase().includes(q)),
    );
  }, [properties, searchQuery]);

  const attentionItems = useMemo(() => {
    const items: { id: string; title: string; detail: string; icon: ComponentProps<typeof Ionicons>['name']; tone: 'warn' | 'info'; route: Href }[] = [];
    for (const request of data.requests.filter((r) => r.status === 'Pending').slice(0, 2)) {
      const property = data.properties.find((p) => p.id === request.propertyId);
      const room = property?.rooms.find((r) => r.id === request.roomId);
      items.push({
        id: `request-${request.id}`,
        title: 'Rental request pending',
        detail: `${request.renterName} • ${property?.name ?? 'Property'}${room ? ` • ${room.label}` : ''}`,
        icon: 'mail-unread-outline',
        tone: 'warn',
        route: routes.landlordTenants as Href,
      });
    }
    for (const bill of summary.overdueBills.slice(0, 2)) {
      items.push({
        id: `bill-${bill.id}`,
        title: 'Overdue payment',
        detail: `${bill.tenantName} • ${formatPeso(bill.amount)} due ${formatShortDate(bill.dueDate)}`,
        icon: 'alert-circle-outline',
        tone: 'warn',
        route: landlordPaymentDetails(bill.id) as Href,
      });
    }
    for (const property of properties.filter((p) => p.availableRooms > 0 && p.occupiedRooms === 0).slice(0, 1)) {
      items.push({
        id: `vacant-${property.id}`,
        title: 'No active tenants yet',
        detail: `${property.name} has ${property.availableRooms} available room${property.availableRooms === 1 ? '' : 's'}.`,
        icon: 'home-outline',
        tone: 'info',
        route: landlordPropertyDetails(property.id) as Href,
      });
    }
    return items.slice(0, 4);
  }, [data.requests, data.properties, properties, summary.overdueBills]);

  const recentTransactions = useMemo(() => {
    return [...data.payments]
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3)
      .map((payment) => {
        const tenant = data.tenants.find((t) => t.id === payment.tenantId);
        const property = data.properties.find((p) => p.id === payment.propertyId);
        const room = property?.rooms.find((r) => r.id === payment.roomId);
        return {
          id: payment.id,
          name: tenant?.fullName ?? 'Tenant',
          meta: `${property?.name ?? 'Property'}${room ? ` • ${room.label}` : ''}`,
          amount: payment.amount,
          date: payment.paidAt,
          billId: payment.billId,
        };
      });
  }, [data.payments, data.tenants, data.properties]);

  if (!session) return null;

  const displayName =
    session.user.username.trim() ||
    session.user.fullName.split(' ')[0] ||
    'BoardPoint user';

  const featuredProperty = filteredProperties[0] ?? properties[0] ?? null;
  const nextDueLabel = summary.nextDueDate ? formatDisplayDate(summary.nextDueDate) : 'No upcoming due date';
  const overviewStatus = summary.overdueCount > 0 ? 'Unpaid' : summary.unpaidCount > 0 ? 'Due soon' : 'Paid';

  const bottomClearance = 92;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenContainer contentContainerStyle={{ paddingBottom: bottomClearance }}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.push(routes.landlordProfile)}
            accessibilityRole="button"
            accessibilityLabel="Open your profile"
            style={styles.profileRow}
          >
            <ProfileAvatar
              name={session.user.fullName}
              avatarUrl={session.user.avatarUrl}
              size={44}
            />
            <View style={styles.profileCopy}>
              <Text style={styles.username} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.greeting} numberOfLines={1}>
                Manage your rentals today
              </Text>
            </View>
          </Pressable>

          <GlassIconButton
            icon="notifications-outline"
            iconColor={colors.primary}
            badgeCount={summary.unreadNotifications}
            onPress={() => router.push(routes.landlordNotifications)}
            accessibilityLabel="Open notifications"
            size={44}
          />
        </View>

        <View style={styles.searchWrap}>
          <GlassSearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search properties or tenants..."
            accessibilityLabel="Search properties or tenants"
          />
        </View>

        <View style={styles.shortcutsRow}>
          {SHORTCUTS.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => router.push(item.route)}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={({ pressed }) => [styles.shortcutItem, pressed && styles.shortcutPressed]}
            >
              <View style={styles.shortcutCircle}>
                {Platform.OS !== 'web' ? (
                  <BlurView
                    intensity={24}
                    tint="light"
                    experimentalBlurMethod="dimezisBlurView"
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}
                <Ionicons name={item.icon} size={21} color={colors.primary} />
              </View>
              <Text style={styles.shortcutLabel} numberOfLines={2}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {!ready ? (
          <View style={{ marginTop: 32, alignItems: 'center' }}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <SectionHeader
                title="My Properties"
                helper="Your rental spaces at a glance."
                actionLabel="View all"
                onAction={() => router.push(routes.landlordProperties)}
              />
              {featuredProperty ? (
                <Pressable
                  onPress={() => router.push(landlordPropertyDetails(featuredProperty.id))}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${featuredProperty.name}`}
                  style={({ pressed }) => [styles.propertyCard, pressed && styles.propertyCardPressed]}
                >
                  <View style={styles.propertyMedia}>
                    {listingPhotoPublicUrl(featuredProperty.photos[0] ?? featuredProperty.imageUri) ? (
                      <Image
                        source={{ uri: listingPhotoPublicUrl(featuredProperty.photos[0] ?? featuredProperty.imageUri) ?? undefined }}
                        style={styles.propertyImage}
                        contentFit="cover"
                        transition={200}
                      />
                    ) : (
                      <View style={styles.propertyPlaceholder}>
                        <Ionicons name="business-outline" size={38} color={colors.primary} />
                        <Text style={styles.propertyPlaceholderText}>No photo yet</Text>
                      </View>
                    )}
                    <View style={styles.propertyBadgeWrap}>
                      <StatusBadge text={featuredProperty.listingStatus} variant={statusVariant(featuredProperty.listingStatus)} dot />
                    </View>
                  </View>
                  <View style={styles.propertyBody}>
                    <Text style={styles.propertyName} numberOfLines={1}>{featuredProperty.name}</Text>
                    <Text style={styles.propertyMeta} numberOfLines={1}>
                      {featuredProperty.totalRooms} rooms • {featuredProperty.occupiedRooms} occupied
                    </Text>
                    <View style={styles.addressRow}>
                      <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
                      <Text style={styles.address} numberOfLines={2}>{featuredProperty.address}</Text>
                    </View>
                    <View style={styles.statsRow}>
                      <View style={styles.statPill}>
                        <Ionicons name="key-outline" size={13} color={colors.primary} />
                        <Text style={styles.statPillText}>{featuredProperty.availableRooms} available</Text>
                      </View>
                      <View style={styles.statPill}>
                        <Ionicons name="people-outline" size={13} color={colors.textSecondary} />
                        <Text style={styles.statPillText}>{summary.activeTenants} active tenants</Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              ) : (
                <Text style={styles.emptyText}>
                  {searchQuery.trim() ? 'No properties match your search.' : 'No properties yet. Add your first property to get started.'}
                </Text>
              )}
            </View>

            <View style={styles.section}>
              <SectionHeader title="Rental Overview" helper="Track rent status and balances." />
              <View style={styles.overviewCard}>
                <View style={styles.overviewHead}>
                  <View style={styles.overviewIconWrap}>
                    <Ionicons name="wallet-outline" size={18} color={colors.primary} />
                  </View>
                  <Text style={styles.overviewLabel}>Outstanding amount</Text>
                  <StatusBadge text={overviewStatus} variant={statusVariant(overviewStatus)} dot />
                </View>
                <Text style={styles.amount}>{formatPeso(summary.outstandingAmount)}</Text>
                <Text style={styles.meta}>{nextDueLabel}</Text>
                <View style={styles.overviewGrid}>
                  <View style={styles.overviewRow}>
                    <Text style={styles.overviewRowLabel}>Overdue balances</Text>
                    <Text style={[styles.overviewRowValue, summary.overdueCount > 0 && styles.overviewRowValueWarn]}>
                      {summary.overdueCount > 0 ? `${formatPeso(summary.overdueAmount)} • ${summary.overdueCount}` : 'None'}
                    </Text>
                  </View>
                  <View style={styles.overviewRow}>
                    <Text style={styles.overviewRowLabel}>Monthly rent roll</Text>
                    <Text style={styles.overviewRowValue}>{formatPeso(summary.monthlyRentRoll)}</Text>
                  </View>
                  <View style={styles.overviewRow}>
                    <Text style={styles.overviewRowLabel}>Unpaid / paid bills</Text>
                    <Text style={styles.overviewRowValue}>{summary.unpaidCount} / {summary.paidCount}</Text>
                  </View>
                </View>
                <View style={styles.action}>
                  <PrimaryButton
                    label="View billing"
                    onPress={() => router.push(routes.landlordBills)}
                    accessibilityLabel="View billing"
                  />
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <SectionHeader title="Needs Attention" helper="Items that may need your action." />
              {attentionItems.length > 0 ? (
                <View style={styles.list}>
                  {attentionItems.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => router.push(item.route)}
                      accessibilityRole="button"
                      accessibilityLabel={item.title}
                      style={({ pressed }) => [styles.attentionCard, pressed && styles.attentionCardPressed]}
                    >
                      <View style={[styles.attentionIcon, item.tone === 'info' && styles.attentionIconInfo]}>
                        <Ionicons name={item.icon} size={18} color={item.tone === 'info' ? colors.infoText : colors.warningText} />
                      </View>
                      <View style={styles.attentionBody}>
                        <Text style={styles.attentionTitle}>{item.title}</Text>
                        <Text style={styles.attentionDetail} numberOfLines={2}>{item.detail}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                    </Pressable>
                  ))}
                </View>
              ) : (
                <Text style={styles.emptyText}>Nothing needs attention right now.</Text>
              )}
            </View>

            <View style={styles.section}>
              <SectionHeader
                title="Recent Transactions"
                helper="Latest recorded rent payments."
                actionLabel="All payments"
                onAction={() => router.push(routes.landlordPayments)}
              />
              {recentTransactions.length > 0 ? (
                <View style={styles.list}>
                  {recentTransactions.map((tx) => (
                    <Pressable
                      key={tx.id}
                      onPress={() => router.push(landlordPaymentDetails(tx.billId))}
                      accessibilityRole="button"
                      accessibilityLabel={`${tx.name} payment ${formatPeso(tx.amount)}`}
                      style={({ pressed }) => [styles.txCard, pressed && styles.txCardPressed]}
                    >
                      <View style={styles.txBody}>
                        <Text style={styles.txName} numberOfLines={1}>{tx.name}</Text>
                        <Text style={styles.txMeta} numberOfLines={1}>{tx.meta}</Text>
                      </View>
                      <View style={styles.txRight}>
                        <Text style={styles.txAmount}>{formatPeso(tx.amount)}</Text>
                        <Text style={styles.txDate}>{formatShortDate(tx.date)}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <Text style={styles.emptyText}>No recorded payments yet.</Text>
              )}
            </View>
          </>
        )}
      </ScreenContainer>

      <LandlordBottomBar active="home" />
    </View>
  );
}
