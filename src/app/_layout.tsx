import '../global.css';
import { useAuthSession } from '@/services/auth';
import { needsRenterProfileCompletion } from '@/services/authNavigation';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
} from '@expo-google-fonts/poppins';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { SplashScreenController } from '../splash';
import { colors } from '../theme';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });

  return (
    <>
      <SplashScreenController fontsReady={fontsLoaded || !!fontError} />
      {(fontsLoaded || fontError) && <RootNavigator />}
    </>
  );
}

function RootNavigator() {
  const { session, hydrated } = useAuthSession();
  // Do not discard a protected deep link while the saved session is restoring.
  if (!hydrated) return null;
  const role = session?.user.role;
  const isAdmin = role === 'super_admin';
  const needsProfileCompletion = !!session && needsRenterProfileCompletion(session);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={needsProfileCompletion}>
        <Stack.Screen name="complete-profile" />
      </Stack.Protected>

      <Stack.Protected guard={!!session && !needsProfileCompletion}>
        <Stack.Screen name="home" />
      </Stack.Protected>

      {/* The whole admin panel is gated on an administrator role. */}
      <Stack.Protected guard={isAdmin}>
        <Stack.Screen name="admin" />
      </Stack.Protected>

      <Stack.Protected guard={!session}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)/sign-in" />
        <Stack.Screen name="(auth)/choose-role" />
        <Stack.Screen name="(auth)/sign-up" />
        <Stack.Screen name="(auth)/landlord-verification-start" />
      </Stack.Protected>

      <Stack.Protected guard={!!session && role === 'renter' && !needsProfileCompletion}>
        <Stack.Screen name="renter" />
      </Stack.Protected>

      <Stack.Protected guard={!!session && role === 'landlord'}>
        <Stack.Screen name="landlord" />
      </Stack.Protected>

      <Stack.Screen name="auth/callback" />
    </Stack>
  );
}
