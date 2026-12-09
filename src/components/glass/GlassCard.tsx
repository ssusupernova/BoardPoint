import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { colors, radii, shadows } from '@/theme';

export type GlassTone = 'ivory' | 'strong' | 'cream' | 'sky';

type Props = {
  children: ReactNode;
  /** Enables real backdrop blur (for overlays, nav capsules, search bars, modals). */
  blur?: boolean;
  /** Blur intensity for expo-blur / CSS backdropFilter. */
  intensity?: number;
  tone?: GlassTone;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

const TONE_BACKGROUNDS: Record<GlassTone, string> = {
  ivory: colors.glass,
  strong: colors.glassStrong,
  cream: colors.glassCream,
  sky: colors.glassSky,
};

const webBlurCache = new Map<number, ViewStyle>();
function getWebBlurStyle(intensity: number): ViewStyle | undefined {
  if (Platform.OS !== 'web') return undefined;
  const px = Math.max(6, Math.round(intensity * 0.45));
  let cached = webBlurCache.get(px);
  if (!cached) {
    cached = {
      backdropFilter: `blur(${px}px)`,
      WebkitBackdropFilter: `blur(${px}px)`,
    } as unknown as ViewStyle;
    webBlurCache.set(px, cached);
  }
  return cached;
}

/**
 * Reusable frosted glass container. Uses real backdrop blur (`GlassView` on
 * supported iOS, `BlurView` on native, CSS `backdropFilter` on web) when
 * `blur` is enabled, and lightweight translucent ivory surfaces for scrolling
 * cards so feed scrolling stays smooth.
 */
export function GlassCard({
  children,
  blur = false,
  intensity = 28,
  tone = 'ivory',
  radius = radii.xl,
  style,
}: Props) {
  const tintBg = TONE_BACKGROUNDS[tone];

  if (blur && Platform.OS === 'ios' && isLiquidGlassAvailable()) {
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor={tintBg}
        style={[styles.base, { borderRadius: radius }, style]}
      >
        {children}
      </GlassView>
    );
  }

  if (blur && Platform.OS !== 'web') {
    return (
      <View style={[styles.base, { borderRadius: radius, backgroundColor: tintBg }, style]}>
        <BlurView
          intensity={intensity}
          tint="light"
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: tintBg }]} pointerEvents="none" />
        {children}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.base,
        { borderRadius: radius, backgroundColor: tintBg },
        blur ? getWebBlurStyle(intensity) : undefined,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderColor: colors.glassBorder,
    overflow: 'hidden',
    ...shadows.card,
  },
});
