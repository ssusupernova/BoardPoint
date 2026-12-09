import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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
};

const TABS: TabConfig[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', route: routes.renterDashboard as Href },
  { key: 'saved', label: 'Saved', icon: 'heart-outline', route: routes.renterSaved as Href },
  { key: 'alerts', label: 'Notifications', icon: 'notifications-outline', route: routes.renterAlerts as Href },
  { key: 'payments', label: 'Payments', icon: 'card-outline', route: routes.renterPayments as Href },
  { key: 'profile', label: 'Profile', icon: 'person-outline', route: routes.renterProfile as Href },
];

const HORIZONTAL_PADDING = 8;
const PILL_INSET = 4;
const ANIMATION_MS = 220;

type Props = {
  active: RenterTab;
};

/**
 * Floating dark frosted glass capsule navigation. A single ivory pill glides to
 * the active destination; on web it previews on hover and settles back on exit.
 */
export function BottomNavigation({ active }: Props) {
  const insets = useSafeAreaInsets();
  const unread = useUnreadCount();
  const [capsuleWidth, setCapsuleWidth] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const translateX = useMemo(() => new Animated.Value(0), []);

  const activeIndex = Math.max(
    0,
    TABS.findIndex((tab) => tab.key === active),
  );
  const displayIndex = hovered ?? activeIndex;

  const itemWidth = useMemo(() => {
    if (capsuleWidth <= 0) return 0;
    return (capsuleWidth - HORIZONTAL_PADDING * 2) / TABS.length;
  }, [capsuleWidth]);

  const pillWidth = itemWidth > 0 ? itemWidth - PILL_INSET * 2 : 0;

  useEffect(() => {
    if (itemWidth <= 0) return;
    const target = HORIZONTAL_PADDING + displayIndex * itemWidth + PILL_INSET;
    if (Platform.OS === 'web') {
      translateX.setValue(target);
      return;
    }
    Animated.timing(translateX, {
      toValue: target,
      duration: ANIMATION_MS,
      useNativeDriver: true,
    }).start();
  }, [displayIndex, itemWidth, translateX]);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}
    >
      <View
        style={styles.capsule}
        onLayout={(event) => setCapsuleWidth(event.nativeEvent.layout.width)}
      >
        {Platform.OS !== 'web' ? (
          <BlurView
            intensity={36}
            tint="dark"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
        ) : null}

        {pillWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.indicator, { width: pillWidth, transform: [{ translateX }] }]}
          />
        ) : null}

        {TABS.map((tab, index) => {
          const isActive = index === displayIndex;
          const badgeCount = tab.key === 'alerts' ? unread : 0;

          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                if (tab.key !== active) router.replace(tab.route);
              }}
              onHoverIn={
                Platform.OS === 'web' && tab.key !== active
                  ? () => setHovered(index)
                  : undefined
              }
              onHoverOut={Platform.OS === 'web' ? () => setHovered(null) : undefined}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab.key === active }}
              accessibilityLabel={
                badgeCount > 0 ? `${tab.label}, ${badgeCount} unread` : tab.label
              }
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
            >
              <View style={styles.iconWrap}>
                <Ionicons
                  name={tab.icon}
                  size={19}
                  color={isActive ? colors.primary : 'rgba(255, 253, 249, 0.82)'}
                />
                {badgeCount > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {badgeCount > 9 ? '9+' : badgeCount}
                    </Text>
                  </View>
                ) : null}
              </View>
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
