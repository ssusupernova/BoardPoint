import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { routes } from '@/routes';
import { colors } from '@/theme';
import { styles } from './LandlordBottomBar.styles';

export type LandlordTab = 'home' | 'properties' | 'tenants' | 'finances' | 'profile';

type TabConfig = {
  key: LandlordTab;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  route: Href;
};

const TABS: TabConfig[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', route: routes.landlordDashboard as Href },
  { key: 'properties', label: 'Properties', icon: 'business-outline', route: routes.landlordProperties as Href },
  { key: 'tenants', label: 'Tenants', icon: 'people-outline', route: routes.landlordTenants as Href },
  { key: 'finances', label: 'Finances', icon: 'wallet-outline', route: routes.landlordBills as Href },
  { key: 'profile', label: 'Profile', icon: 'person-outline', route: routes.landlordProfile as Href },
];

type Props = {
  active: LandlordTab;
};

export function LandlordBottomBar({ active }: Props) {
  const insets = useSafeAreaInsets();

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
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                if (!isActive) router.replace(tab.route);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
            >
              <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
                <Ionicons
                  name={tab.icon}
                  size={19}
                  color={isActive ? colors.primary : colors.ivory}
                />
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
