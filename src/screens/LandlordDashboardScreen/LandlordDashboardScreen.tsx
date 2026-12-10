import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo/router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { GlassIconButton } from '@/components/glass';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import { PaymentOverviewCard } from '@/components/renter/dashboard/PaymentOverviewCard/PaymentOverviewCard';
import { PropertyCard } from '@/components/renter/dashboard/PropertyCard/PropertyCard';
import { MaintenanceCard } from '@/components/renter/dashboard/MaintenanceCard/MaintenanceCard';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { useLandlordData } from '@/services/landlordData';
import { useUnreadCount } from '@/services/notifications';
import { colors } from '@/theme';
import { styles } from './LandlordDashboardScreen.styles';

const SHORTCUTS = [
  { label: 'Record Payment', icon: 'cash-outline', route: routes.landlordPayments },
  { label: 'Create Bill', icon: 'receipt-outline', route: routes.landlordBills },
  { label: 'Add Tenant', icon: 'user-plus-outline', route: routes.landlordTenants },
  { label: 'Add Property', icon: 'home-outline', route: routes.landlordAddProperty },
];

export default function LandlordDashboardScreen() {
  const router = useRouter();
  const { session } = useAuthSession();
  const { properties, tenants, bills, payments } = useLandlordData();
  const unread = useUnreadCount();

  if (!session) return null;

  const displayName = session.user.username.trim() || session.user.fullName.split(' ')[0] || 'BoardPoint user';

  const propertyCount = properties?.length ?? 0;
  const activeTenancies = tenants?.length ?? 0;
  const outstandingBills = bills?.filter((b) => b.kind !== 'expense') ?? [];
  const recentPayments = payments?.slice(0, 3) ?? [];

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable onPress={() => router.push(routes.landlordProfile)} accessibilityRole="button" accessibilityLabel="Open profile" style={styles.profileRow}>
          <ProfileAvatar name={session.user.fullName} uri={null} avatarUrl={null} size={44} />
          <View style={styles.profileCopy}>
            <Text style={styles.username} numberOfLines={1}>{displayName}</Text>
            <Text style={styles.subtitle}>Manage your rentals today.</Text>
          </View>
        </Pressable>

        <GlassIconButton icon="notifications-outline" iconColor={colors.primary} badgeCount={unread} onPress={() => router.push(routes.landlordNotifications)} accessibilityLabel="Open notifications" size={44} />
      </View>

      <View style={styles.shortcutsRow}>
        {SHORTCUTS.map((item) => (
          <Pressable key={item.label} onPress={() => router.push(item.route)} accessibilityRole="button" accessibilityLabel={item.label} style={({ pressed }) => [styles.shortcutItem, pressed && styles.shortcutPressed]}>
            <View style={styles.shortcutCircle}>
              <Ionicons name={item.icon} size={21} color={colors.primary} />
            </View>
            <Text style={styles.shortcutLabel} numberOfLines={1}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} bounces={true} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <SectionHeader title="My Properties" />
          {propertyCount > 0 ? (
            <View style={styles.list}>
              <Text>{propertyCount} property{propertyCount > 1 ? 's' : ''}</Text>
            </View>
          ) : (
            <Text style={styles.emptyText}>No properties.</Text>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader title="Rental Overview" />
          {activeTenancies > 0 ? (
            <View style={styles.list}>
              {bills?.filter((b) => b.kind !== 'expense')?.length > 0 ? (
                <OutlineButton key={bills?.filter((b) => b.kind !== 'expense')?.length > 0 ? 1 : 0} label="test" />
              ) : (
                <Text style={styles.emptyText}>No outstanding tasks.</Text>
              )}
            </View>
          ) : (
            <Text style={styles.emptyText}>No active tenants.</Text>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader title="Needs Attention" actionLabel="View all" />
          {bills?.filter((b) => b.kind !== 'expense')?.length > 0 ? null : (
            <Text style={styles.emptyText}>No outstanding tasks.</Text>
          )}
          <OutlineButton label="Report a maintenance issue" icon="construct-outline" onPress={() => router.push(routes.landlordMaintenance)} />
        </View>

        <View style={styles.section}>
          <SectionHeader title="Recent Transactions" actionLabel="View all" />
          {recentPayments.length > 0 ? recentPayments.slice(0, 3).map((p) => (
            <OutlineButton key={p.id} label={String(p.amount)} disabled />
          )) : null}
          {recentPayments.length === 0 && <Text style={styles.emptyText}>No recent transactions.</Text>}
          <OutlineButton label="View all transactions" icon="search-outline" onPress={() => router.push(routes.landlordBills)} />
        </View>
      </ScrollView>

      <View style={styles.bottomNavContainer}>
        <LandlordBottomBar active="home" />
      </View>
    </View>
  );
}