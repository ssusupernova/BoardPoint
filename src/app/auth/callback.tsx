import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/backend/config/supabase';
import { GlassBackground } from '@/components/glass';
import { BrandHeader } from '@/components/auth/BrandHeader/BrandHeader';
import { ErrorBanner } from '@/components/auth/ErrorBanner/ErrorBanner';
import { LoginButton } from '@/components/auth/LoginButton/LoginButton';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { resolvePostAuthRoute } from '@/services/authNavigation';
import { colors, fonts, spacing } from '@/theme';

function readHashParam(name: string): string | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  const hash = window.location.hash;
  if (!hash || hash.length < 2) return undefined;
  return new URLSearchParams(hash.slice(1)).get(name) ?? undefined;
}

export default function OAuthCallbackScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ code?: string; error?: string }>();
  const { session, hydrated, error: authError } = useAuthSession();
  const [nativeExchangeError, setNativeExchangeError] = useState<string | null>(null);
  const [nativeExchangeDone, setNativeExchangeDone] = useState(false);
  const navigatedRef = useRef(false);
  const nativeExchangeAttemptedRef = useRef(false);

  const codeParam = typeof params.code === 'string' ? params.code : undefined;
  const errorParam =
    (typeof params.error === 'string' ? params.error : undefined) ?? readHashParam('error');

  const exchangingNativeCode =
    Platform.OS !== 'web' && hydrated && !session && Boolean(codeParam) && !nativeExchangeDone;

  const callbackError = (() => {
    if (session || !hydrated || exchangingNativeCode) return null;
    if (nativeExchangeError) return nativeExchangeError;
    if (authError) return authError;
    if (errorParam && errorParam !== 'access_denied') {
      return 'Google sign-in was interrupted. Please try again.';
    }
    if (codeParam && errorParam !== 'access_denied') {
      return 'Your Google sign-in link expired or could not be completed. Please try again.';
    }
    return null;
  })();

  useEffect(() => {
    if (Platform.OS === 'web' || !hydrated || session || !codeParam) return;
    if (nativeExchangeAttemptedRef.current) return;
    nativeExchangeAttemptedRef.current = true;

    void supabase.auth
      .exchangeCodeForSession(codeParam)
      .then(({ error }) => {
        if (error) {
          setNativeExchangeError('Your Google sign-in link expired. Please start again.');
        }
      })
      .catch(() => {
        setNativeExchangeError('We couldn’t complete Google sign-in. Please try again.');
      })
      .finally(() => {
        setNativeExchangeDone(true);
      });
  }, [codeParam, hydrated, session]);

  useEffect(() => {
    if (!hydrated || exchangingNativeCode) return;

    if (session) {
      if (navigatedRef.current) return;
      navigatedRef.current = true;
      let cancelled = false;
      void resolvePostAuthRoute(session).then((target) => {
        if (!cancelled) {
          router.replace(target);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    if (callbackError) return;

    if (!navigatedRef.current) {
      navigatedRef.current = true;
      router.replace(routes.signIn);
    }
  }, [callbackError, exchangingNativeCode, hydrated, session]);

  return (
    <GlassBackground style={styles.root}>
      <StatusBar style="dark" />

      <View
        style={[
          styles.content,
          { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View style={styles.inner}>
          <BrandHeader />

          {callbackError ? (
            <View style={styles.card}>
              <Text style={styles.title}>Google sign-in didn’t finish</Text>
              <View style={styles.bannerWrap}>
                <ErrorBanner message={callbackError} />
              </View>
              <View style={styles.actionWrap}>
                <LoginButton
                  label="Back to sign in"
                  accessibilityLabel="Return to sign in"
                  onPress={() => router.replace(routes.signIn)}
                />
              </View>
            </View>
          ) : (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingTitle}>Completing Google sign-in…</Text>
              <Text style={styles.loadingSubtitle}>
                Setting up your BoardPoint session.
              </Text>
            </View>
          )}
        </View>
      </View>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  decorativeCircle: {
    position: 'absolute',
    top: -120,
    right: -110,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: colors.decorativeCircle,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  loadingCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 64,
  },
  loadingTitle: {
    marginTop: spacing.lg,
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  loadingSubtitle: {
    marginTop: spacing.xs,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  card: {
    marginTop: spacing.xxl,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 22,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  bannerWrap: {
    marginTop: spacing.lg,
  },
  actionWrap: {
    marginTop: spacing.xl,
  },
});
