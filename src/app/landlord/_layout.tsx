import { Redirect, Stack, usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { colors, fonts } from '@/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { useLandlordVerification } from '@/services/landlordVerification';
import { retryLandlordWorkspace, useLandlordDataError } from '@/services/landlordData';
import { ErrorBanner } from '@/components/auth/ErrorBanner/ErrorBanner';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { LANDLORD_THEME } from '@/styles/landlord/styles';
import { LandlordBottomBar, type LandlordTab } from '@/components/landlord/LandlordBottomBar';

const destinations: Record<string, LandlordTab> = {
  '/landlord': 'home', '/landlord/properties': 'properties', '/landlord/tenants': 'tenants',
  '/landlord/bills': 'finances', '/landlord/profile': 'profile',
};

/**
 * Nested stack for the landlord area. Every route under `src/app/landlord`
 * lives here so the root layout's landlord guard protects the whole subtree.
 */
export default function LandlordLayout() {
  const pathname = usePathname();
  const active = destinations[pathname.replace(/\/+$/, '')];
  const router = useRouter();
  const { session } = useAuthSession();
  const verification = useLandlordVerification(session?.user.id);
  const approved = verification.status === 'approved';
  const page = pathname.replace(/\/+$/, '').split('/')[2];
  const scope = !page ? 'all' : ['profile', 'edit-profile', 'settings', 'change-password', 'notification-settings', 'verification'].includes(page)
    ? 'account' : page === 'requests' || page === 'notifications' ? page
    : page === 'leases' || page === 'tenant-new' || page.startsWith('room') ? 'tenancies'
    : page.startsWith('prop') || page === 'maintenance' ? 'properties'
    : page.startsWith('tenant') || page.startsWith('payment') ? 'rent' : 'financial';
  const dataError = useLandlordDataError(approved, scope);
  useEffect(() => {
    if (!approved || scope === 'account') return;
    if (page !== 'requests' && page !== 'notifications') void retryLandlordWorkspace(true);
    const timer = setInterval(() => void retryLandlordWorkspace(true), 60000);
    return () => clearInterval(timer);
  }, [approved, scope, page]);

  if (verification.loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={LANDLORD_THEME.primary} />
        <Text style={{ marginTop: 12, color: LANDLORD_THEME.textSecondary, fontFamily: fonts.regular }}>
          Checking landlord verification…
        </Text>
      </View>
    );
  }

  if (verification.error) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background }}>
        <Text style={{ color: LANDLORD_THEME.textPrimary, textAlign: 'center', fontFamily: fonts.regular }}>
          {verification.error}
        </Text>
        <Pressable onPress={() => void verification.refresh()} style={{ padding: 14 }}>
          <Text style={{ color: LANDLORD_THEME.primaryDark, fontFamily: fonts.bold }}>
            Try again
          </Text>
        </Pressable>
      </View>
    );
  }

  if (!approved) {
    const needsApplication =
      verification.status === null ||
      verification.status === 'rejected' ||
      verification.status === 'more_information_requested';
    const verificationPath = needsApplication
      ? routes.landlordVerification
      : routes.landlordVerificationPending;
    const currentPath = pathname.replace(/\/+$/, '');
    const allowedPath = needsApplication
      ? '/landlord/verification'
      : '/landlord/verification/pending';

    if (currentPath !== allowedPath) {
      return <Redirect href={verificationPath} />;
    }
  }

  return (
    <View style={{ flex: 1 }}>
      {!approved ? (
        <SafeAreaView edges={['top']} accessibilityRole="alert"
          style={{
            paddingHorizontal: 16,
            paddingVertical: 10,
            backgroundColor: LANDLORD_THEME.badgePeachBg,
            borderBottomWidth: 1,
            borderBottomColor: LANDLORD_THEME.border,
          }}
        >
          <Text style={{ color: LANDLORD_THEME.badgePeachText, fontSize: 12, fontFamily: fonts.bold }}>
            View-only mode · property and account changes unlock after admin approval.
          </Text>
        </SafeAreaView>
      ) : null}
      {dataError && page !== 'bills' ? (
        <SafeAreaView edges={approved ? ['top'] : []}>
          <ErrorBanner message={dataError} />
          {page ? <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace(routes.landlordDashboard)} style={{ padding: 8 }}><Text>Back</Text></Pressable> : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => void retryLandlordWorkspace(approved)}
            style={{ paddingHorizontal: 16, paddingVertical: 8 }}
          >
            <Text style={{ color: LANDLORD_THEME.primaryDark, fontFamily: fonts.bold }}>
              Retry data sync
            </Text>
          </Pressable>
        </SafeAreaView>
      ) : null}
      <Stack
        key={session?.user.id}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={approved}>
          <Stack.Screen name="requests" />
          <Stack.Screen name="expense-new" />
          <Stack.Screen name="payment-new" />
          <Stack.Screen name="room-new" />
          <Stack.Screen name="tenant-new" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="change-password" />
          <Stack.Screen name="notification-settings" />
          <Stack.Screen name="statement" />
        </Stack.Protected>
      </Stack>
      {approved && active && <LandlordBottomBar active={active} />}
    </View>
  );
}
