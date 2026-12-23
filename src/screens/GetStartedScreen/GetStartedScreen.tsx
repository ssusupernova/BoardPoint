import { BoardPointLogo } from '@/components/common/BoardPointLogo';
import { routes } from '@/routes';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from './GetStartedScreen.styles';

const HERO_PHOTO = require('../../../assets/images/get-started-background.webp.jpg');

export default function GetStartedScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <View style={styles.stage}>
        <Image
          source={HERO_PHOTO}
          style={styles.photo}
          contentFit="cover"
          contentPosition="center"
          accessibilityLabel="Cozy caramel-brown reading chair, wooden bookshelf, warm pendant lights, and cream interior"
        />

        <LinearGradient
          colors={['rgba(38, 25, 17, 0.30)', 'rgba(38, 25, 17, 0.0)']}
          style={styles.topVeil}
          pointerEvents="none"
        />

        <LinearGradient
          colors={['rgba(38, 25, 17, 0.0)', 'rgba(38, 25, 17, 0.52)']}
          style={styles.bottomVeil}
          pointerEvents="none"
        />

        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.topBar, { paddingTop: insets.top + 14 }]}>
          <View style={styles.brandPill}>
            <BoardPointLogo size={30} />
            <Text style={styles.brandName}>BoardPoint</Text>
          </View>
        </View>

        <View style={styles.spacer} />

        <View style={styles.overlayOuter}>
          <View style={styles.overlayGlass}>
            {Platform.OS === 'ios' ? (
              <BlurView
                intensity={42}
                tint="dark"
                experimentalBlurMethod="dimezisBlurView"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <LinearGradient
              colors={['rgba(54, 37, 25, 0.14)', 'rgba(42, 28, 19, 0.56)']}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />

            <View style={[styles.overlayInner, { paddingBottom: Math.max(insets.bottom + 18, 28) }]}>
              <Text style={styles.headline}>
                {'Connecting Spaces. Creating Homes.'}
              </Text>

              <Text style={styles.subtitle}>
                Discover comfortable spaces curated for your lifestyle and budget.
              </Text>

              <Pressable
                onPress={() => router.push(routes.chooseRole)}
                accessibilityRole="button"
                accessibilityLabel="Get Started"
                style={({ pressed }) => [styles.ctaButton, pressed && styles.ctaPressed]}
              >
                <Text style={styles.ctaText}>Get Started</Text>
              </Pressable>

              <Pressable
                onPress={() => router.push(routes.signIn)}
                accessibilityRole="button"
                accessibilityLabel="Already have an account? Sign in"
                style={({ pressed }) => [styles.signInRow, pressed && styles.signInPressed]}
              >
                <Text style={styles.signInPrompt}>Already have an account? </Text>
                <Text style={styles.signInAction}>Sign in</Text>
              </Pressable>
            </View>
          </View>
        </View>
        </ScrollView>
      </View>
    </View>
  );
}
