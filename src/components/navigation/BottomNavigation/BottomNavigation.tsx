import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { routes } from '@/routes';
import { useUnreadCount } from '@/services/notifications';
import { colors } from '@/theme';
import { styles } from './BottomNavigation.styles';

export type RenterTab = 'home' | 'saved' | 'alerts' | 'payments' | 'profile';

type TabConfig = {
  key: RenterTab;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  route: Href;
  isCenter?: boolean;
};

const TABS: TabConfig[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', route: routes.renterDashboard as Href },
  { key: 'saved', label: 'Saved', icon: 'heart-outline', route: routes.renterSaved as Href },
  {
    key: 'alerts',
    label: 'Notifications',
    icon: 'notifications-outline',
    route: routes.renterAlerts as Href,
    isCenter: true,
  },
  { key: 'payments', label: 'Payments', icon: 'card-outline', route: routes.renterPayments as Href },
  { key: 'profile', label: 'Profile', icon: 'person-outline', route: routes.renterProfile as Href },
];

type Props = {
  active: RenterTab;
};

/**
 * Floating dark frosted glass capsule navigation (`rgba(74, 52, 37, 0.72)`)
 * preserving all five existing renter destinations.
 */
export function BottomNavigation({ active }: Props) {
  const insets = useSafeAreaInsets();
  const unread = useUnreadCount();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}
    >
      <View style={styles.capsule}>
        {Platform.OS !== 'web' ? (
          <BlurView
            intensity={36}
            tint="dark"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
        ) : null}

        {TABS.map((tab) => {
          const isActive = tab.key === active;
          const badgeCount = tab.key === 'alerts' ? unread : 0;

          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                if (!isActive) router.replace(tab.route);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={
                badgeCount > 0 ? `${tab.label}, ${badgeCount} unread` : tab.label
              }
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
            >
              {tab.isCenter ? (
                <View style={[styles.centerControl, isActive && styles.centerControlActive]}>
                  <Ionicons name={tab.icon} size={20} color={colors.primary} />
                  {badgeCount > 0 ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {badgeCount > 9 ? '9+' : badgeCount}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
                  <Ionicons
                    name={tab.icon}
                    size={19}
                    color={isActive ? colors.primary : colors.ivory}
                  />
                </View>
              )}
              <Text
                style={[styles.label, isActive && styles.labelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
