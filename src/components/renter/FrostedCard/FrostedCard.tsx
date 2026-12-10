import type { ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { styles } from './FrostedCard.styles';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Single frosted glass section container with translucent warm ivory styling on
 * supported platforms and an opaque warm ivory fallback where blur is unsupported.
 */
export function FrostedCard({ children, style }: Props) {
  if (Platform.OS === 'ios' && isLiquidGlassAvailable()) {
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor="rgba(255, 253, 249, 0.72)"
        style={[styles.base, styles.nativeGlass, style]}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        styles.base,
        Platform.OS === 'web' ? styles.webGlass : styles.opaqueFallback,
        style,
      ]}
    >
      {children}
    </View>
  );
}
