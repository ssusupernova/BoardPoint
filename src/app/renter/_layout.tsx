import { Stack, usePathname } from 'expo-router';
import { View } from 'react-native';
import { BottomNavigation, type RenterTab } from '@/components/navigation/BottomNavigation/BottomNavigation';
import { colors } from '@/theme';
import { useAuthSession } from '@/services/auth';

/**
 * Nested stack for the renter area. Every route under `src/app/renter` lives
 * here so the root layout's renter guard protects the whole subtree.
 */
const destinations: Record<string, RenterTab> = {
  '/renter': 'home', '/renter/saved': 'saved', '/renter/alerts': 'alerts',
  '/renter/payments': 'payments', '/renter/profile': 'profile',
};

export default function RenterLayout() {
  const { session } = useAuthSession();
  const active = destinations[usePathname().replace(/\/+$/, '')];
  return (
    <View style={{ flex: 1 }}>
      <Stack
        key={session?.user.id}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      {active && <BottomNavigation active={active} />}
    </View>
  );
}
