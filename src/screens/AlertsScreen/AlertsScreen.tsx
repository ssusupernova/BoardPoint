import { GlassIconButton } from "@/components/glass";
import { RenterScreen } from "@/components/navigation/RenterScreen/RenterScreen";
import { FilterTabs } from "@/components/renter/FilterTabs/FilterTabs";
import { NotificationCard } from "@/components/renter/notifications/NotificationCard/NotificationCard";
import { OutlineButton } from "@/components/ui/OutlineButton/OutlineButton";
import type { AppNotification, NotificationAction } from "@/data/types";
import { routes } from "@/routes";
import {
  markAllNotificationsRead,
  markNotificationRead,
  useNotificationsState,
} from "@/services/notifications";
import { colors } from "@/theme";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { styles } from "./AlertsScreen.styles";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "bills", label: "Bills" },
  { key: "maintenance", label: "Maintenance" },
  { key: "requests", label: "Requests" },
];

type Bucket = "today" | "yesterday" | "earlier";

function bucketOf(notification: AppNotification): Bucket {
  if (!notification.createdAt)
    return notification.day === "today" ? "today" : "earlier";
  const date = new Date(notification.createdAt);
  if (Number.isNaN(date.getTime())) return "earlier";
  const today = new Date();
  const startOf = (value: Date) =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const diffDays = Math.round((startOf(today) - startOf(date)) / 86_400_000);
  if (diffDays <= 0) return "today";
  if (diffDays === 1) return "yesterday";
  return "earlier";
}

function matchesFilter(notification: AppNotification, filter: string): boolean {
  if (filter === "all") return true;
  if (filter === "requests") return notification.category === "request";
  if (filter === "bills") {
    return (
      notification.category === "bills" || notification.category === "rent"
    );
  }
  if (filter === "maintenance") return notification.category === "maintenance";
  return false;
}

const GROUP_ORDER: { key: Bucket; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "earlier", label: "Earlier" },
];

export default function AlertsScreen() {
  const router = useRouter();
  const { notifications, loading, error, reload } = useNotificationsState();
  const [filter, setFilter] = useState("all");
  const unread = notifications.reduce(
    (count, item) => (item.read ? count : count + 1),
    0,
  );

  const groups = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        ...group,
        items: notifications.filter(
          (item) => bucketOf(item) === group.key && matchesFilter(item, filter),
        ),
      })),
    [notifications, filter],
  );

  const total = groups.reduce((count, group) => count + group.items.length, 0);

  const openNotification = (action?: NotificationAction) => {
    if (!action) return;
    switch (action.kind) {
      case 'request':
        router.push(action.requestId ? routes.renterRequest(action.requestId) : routes.renterApplications);
        break;
      case "maintenance":
        router.push(routes.renterMaintenance);
        break;
      case "bills":
        router.push(routes.renterBills);
        break;
      case "receipt":
        router.push(routes.renterReceipt(action.receiptId));
        break;
    }
  };

  const handleOpen = (notification: AppNotification) => {
    void markNotificationRead(notification.id)
      .catch(() => undefined)
      .finally(reload);
    openNotification(notification.action);
  };

  const markAll = () => {
    if (unread === 0) return;
    void markAllNotificationsRead()
      .catch(() => undefined)
      .finally(reload);
  };

  return (
    <RenterScreen
      active="alerts"
      title="Notifications"
      subtitle="A heads-up for everything at home."
      headerRight={
        <View style={unread === 0 ? styles.headerActionMuted : undefined}>
          <GlassIconButton
            icon="checkmark-done-outline"
            iconColor={colors.primary}
            onPress={markAll}
            accessibilityLabel="Mark all notifications as read"
            size={44}
          />
        </View>
      }
    >
      <View style={styles.filters}>
        <FilterTabs options={FILTERS} active={filter} onChange={setFilter} />
      </View>

      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.emptyText}>Loading your notifications…</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Text style={styles.emptyText}>{error}</Text>
          <View style={styles.stateAction}>
            <OutlineButton
              label="Try again"
              icon="refresh-outline"
              onPress={reload}
            />
          </View>
        </View>
      ) : total === 0 ? (
        <Text style={styles.emptyText}>
          Nothing here yet. Updates about bills, requests, and maintenance will
          appear here.
        </Text>
      ) : (
        groups.map((group) =>
          group.items.length ? (
            <View key={group.key} style={styles.group}>
              <Text style={styles.groupLabel}>{group.label}</Text>
              <View style={styles.list}>
                {group.items.map((notification) => (
                  <NotificationCard
                    key={notification.id}
                    notification={notification}
                    onPress={() => handleOpen(notification)}
                    onAction={() => handleOpen(notification)}
                  />
                ))}
              </View>
            </View>
          ) : null,
        )
      )}
    </RenterScreen>
  );
}
