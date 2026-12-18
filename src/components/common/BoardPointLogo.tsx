import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { colors, shadows } from '@/theme';

const OFFICIAL_LOGO = require('../../../assets/images/boardpoint-logo.png');

type Props = {
  size?: number;
  /** Shows a soft ivory rounded frame behind the logo (ideal over photos). */
  framed?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Centralized official BoardPoint mark (`assets/images/boardpoint-logo.png`).
 * Preserves the original 618:463 proportions without stretching or substitution.
 */
export function BoardPointLogo({ size = 44, framed = true, style }: Props) {
  const imageSize = Math.round(size * 0.78);

  if (!framed) {
    return (
      <View style={style} accessibilityLabel="BoardPoint logo" accessibilityRole="image">
        <Image
          source={OFFICIAL_LOGO}
          style={{ width: size * 1.33, height: size }}
          contentFit="contain"
        />
      </View>
    );
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.ivory,
          borderWidth: 1,
          borderColor: colors.glassBorder,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          ...shadows.subtle,
        },
        style,
      ]}
      accessibilityLabel="BoardPoint logo"
      accessibilityRole="image"
    >
      <Image
        source={OFFICIAL_LOGO}
        style={{ width: imageSize, height: imageSize }}
        contentFit="contain"
      />
    </View>
  );
}
