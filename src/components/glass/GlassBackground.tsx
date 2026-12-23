import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Global BoardPoint layered ivory canvas with a soft sky-blue glow in the
 * upper-right and a gentle warm cream glow in the lower-left.
 */
export function GlassBackground({ children, style }: Props) {
  return (
    <View style={[styles.root, style]}>
      <LinearGradient
        colors={[colors.ivory, '#FDF8F0', '#FBF1E3']}
        locations={[0, 0.55, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.glows} pointerEvents="none">
        <LinearGradient
          colors={['rgba(152, 197, 226, 0.28)', 'rgba(152, 197, 226, 0.08)', 'rgba(152, 197, 226, 0)']}
          start={{ x: 1, y: 0 }}
          end={{ x: 0.2, y: 0.7 }}
          style={styles.topRightGlow}
        />
        <LinearGradient
          colors={['rgba(253, 236, 216, 0)', 'rgba(253, 236, 216, 0.55)', 'rgba(191, 126, 70, 0.08)']}
          start={{ x: 0.8, y: 0.2 }}
          end={{ x: 0, y: 1 }}
          style={styles.bottomLeftGlow}
        />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ivory,
  },
  glows: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  topRightGlow: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 340,
    height: 340,
    borderRadius: 170,
  },
  bottomLeftGlow: {
    position: 'absolute',
    bottom: -80,
    left: -80,
    width: 360,
    height: 360,
    borderRadius: 180,
  },
});
