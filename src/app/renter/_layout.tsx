import { Stack } from 'expo-router';
import { colors } from '@/theme';
import { useAuthSession } from '@/services/auth';

/**
 * Nested stack for the renter area. Every route under `src/app/renter` lives
 * here so the root layout's renter guard protects the whole subtree.
 */
export default function RenterLayout() {
  const { session } = useAuthSession();
  return (
    <Stack
      key={session?.user.id}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
