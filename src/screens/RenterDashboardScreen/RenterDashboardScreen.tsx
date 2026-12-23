import { ProfileAvatar } from "@/components/common/ProfileAvatar/ProfileAvatar";
import { GlassIconButton, GlassSearchBar } from "@/components/glass";
import { RenterScreen } from "@/components/navigation/RenterScreen/RenterScreen";
import { SectionHeader } from "@/components/renter/SectionHeader/SectionHeader";
import { FindRoomDashboard } from "@/components/renter/dashboard/FindRoomDashboard/FindRoomDashboard";
import { MaintenanceCard } from "@/components/renter/dashboard/MaintenanceCard/MaintenanceCard";
import { PaymentOverviewCard } from "@/components/renter/dashboard/PaymentOverviewCard/PaymentOverviewCard";
import { PropertyCard } from "@/components/renter/dashboard/PropertyCard/PropertyCard";
import { ReminderCard } from "@/components/renter/dashboard/ReminderCard/ReminderCard";
import { OutlineButton } from "@/components/ui/OutlineButton/OutlineButton";
import { routes } from "@/routes";
import { useAuthSession } from "@/services/auth";
import { useAvatarUrl } from "@/services/avatar";
import { useMaintenanceTickets } from "@/services/maintenance";
import { useUnreadCount } from "@/services/notifications";
import { useRenterBillingState } from "@/services/renterBilling";
import { colors } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BlurView } from "expo-blur";
import { useRouter, type Href } from "expo-router";
import { useState, type ComponentProps } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { styles } from "./RenterDashboardScreen.styles";

const SHORTCUTS: {
  label: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  route: Href;
}[] = [
  {
    label: "Maintenance",
    icon: "build-outline",
    route: routes.renterMaintenance,
  },
  {
    label: "Rental Requests",
    icon: "document-text-outline",
    route: routes.renterApplications,
  },
  {
    label: "Explore Map",
    icon: "map-outline",
    route: routes.renterRoomsNearby,
  },
  { label: "Preferences", icon: "options-outline", route: routes.preferences },
];

export default function RenterDashboardScreen() {
  const router = useRouter();
  const { session } = useAuthSession();
  const avatar = useAvatarUrl(session?.user.id ?? null);
  const unread = useUnreadCount();
  const tickets = useMaintenanceTickets();
  const billing = useRenterBillingState();
  const [searchQuery, setSearchQuery] = useState("");

  if (!session) return null;

  const displayName =
    session.user.username.trim() ||
    session.user.fullName.split(" ")[0] ||
    "BoardPoint user";
  const tenancy = billing.tenancy;

  const handleSearchSubmit = () => {
    const trimmed = searchQuery.trim();
    router.push(
      trimmed ? routes.renterRoomsSearch(trimmed) : routes.renterRooms,
    );
  };

  return (
    <RenterScreen active="home">
      <View style={styles.header}>
        <Pressable
          onPress={() => router.push(routes.renterProfile)}
          accessibilityRole="button"
          accessibilityLabel="Open your profile"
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
            <Text style={styles.greeting} numberOfLines={1}>
              {tenancy?.status === 'Reserved' ? 'Awaiting move-in' : tenancy
                ? "Welcome back home today"
                : "Find your next home today"}
            </Text>
          </View>
        </Pressable>

        <GlassIconButton
          icon="notifications-outline"
          iconColor={colors.primary}
          badgeCount={unread}
          onPress={() => router.push(routes.renterAlerts)}
          accessibilityLabel="Open notifications"
          size={44}
        />
      </View>

      <View style={styles.searchWrap}>
        <GlassSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearchSubmit}
          placeholder="Find your ideal boarding house..."
          accessibilityLabel="Find your ideal boarding house"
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
              {Platform.OS === "ios" ? (
                <BlurView
                  intensity={24}
                  tint="light"
                  experimentalBlurMethod="dimezisBlurView"
                  style={StyleSheet.absoluteFill}
                />
              ) : null}
              <Ionicons name={item.icon} size={21} color={colors.primary} />
            </View>
            <Text style={styles.shortcutLabel} numberOfLines={1}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {billing.loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : billing.error ? (
        <>
          <Text accessibilityRole="alert" style={styles.emptyText}>{billing.error}</Text>
          <Pressable accessibilityRole="button" onPress={billing.reload}><Text>Retry</Text></Pressable>
          <FindRoomDashboard userId={session.user.id} />
        </>
      ) : !tenancy ? (
        <FindRoomDashboard userId={session.user.id} />
      ) : (
        <>
          <View style={styles.section}>
            <SectionHeader title={tenancy.status === 'Reserved' ? 'Your reservation' : 'Your Home'} />
            <PropertyCard
              tenancy={tenancy}
              key={tenancy.id}
              photoUris={tenancy.photoUris}
              onViewTenancy={() => router.push(routes.renterTenancy)}
            />
          </View>

          <View style={styles.section}>
            <SectionHeader title="Payment Overview" />
            {billing.overview ? (
              <PaymentOverviewCard
                overview={billing.overview}
                onViewBills={() => router.push(routes.renterBills)}
              />
            ) : (
              <Text style={styles.emptyText}>
                {tenancy.status === 'Reserved' ? 'Awaiting confirmed move-in.' : 'You’re all paid up for now.'}
              </Text>
            )}
          </View>

          <FindRoomDashboard userId={session.user.id} />

          <View style={styles.section}>
            <SectionHeader
              title="Coming Up"
              actionLabel="All updates"
              onAction={() => router.push(routes.renterAlerts)}
            />
            {billing.reminders.slice(0, 2).length > 0 ? (
              <View style={styles.list}>
                {billing.reminders.slice(0, 2).map((reminder) => (
                  <ReminderCard key={reminder.id} reminder={reminder} />
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>No upcoming rent or bills.</Text>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="Maintenance"
              actionLabel="History"
              onAction={() => router.push(routes.renterMaintenance)}
            />
            {tickets[0] ? (
              <MaintenanceCard
                ticket={tickets[0]}
                onPress={() => router.push(routes.renterMaintenance)}
              />
            ) : (
              <Text style={styles.emptyText}>No maintenance requests yet.</Text>
            )}
            <View style={styles.maintenanceAction}>
              <OutlineButton
                label="Report a maintenance issue"
                icon="construct-outline"
                onPress={() => router.push(routes.renterReportIssue)}
              />
            </View>
          </View>
        </>
      )}
    </RenterScreen>
  );
}
