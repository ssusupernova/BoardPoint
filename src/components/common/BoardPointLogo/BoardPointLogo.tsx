import {
  Image,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { boardPointLogo } from '@/theme/branding';
import { colors } from '@/theme';
import { styles } from './BoardPointLogo.styles';

export type BoardPointLogoProps = {
  /** Square size for the logo mark (px). Defaults to 40. */
  size?: number;
  /** Explicit mark width; overrides `size` for the width only. */
  width?: number;
  /** Explicit mark height; overrides `size` for the height only. */
  height?: number;
  /** Render the "BoardPoint" wordmark next to the mark. */
  showWordmark?: boolean;
  /** Optional tagline under the wordmark (requires `showWordmark`). */
  tagline?: string;
  /** Wordmark color. */
  color?: string;
  /** Tagline color. */
  taglineColor?: string;
  /** Wordmark font size; defaults to half of `size`. */
  wordmarkSize?: number;
  /** Tagline font size; defaults relative to the wordmark. */
  taglineSize?: number;
  /** Letter spacing for the tagline. */
  taglineLetterSpacing?: number;
  /** Space between the mark and the copy. */
  gap?: number;
  /** Lay the mark beside (row) or above (stacked) the copy. */
  orientation?: 'row' | 'stacked';
  /** Extra container styles. */
  style?: StyleProp<ViewStyle>;
  /** Style applied to the wordmark Text. */
  wordmarkStyle?: StyleProp<TextStyle>;
  /** Style applied to the tagline Text. */
  taglineStyle?: StyleProp<TextStyle>;
  /** Accessibility label for the whole lockup. */
  accessibilityLabel?: string;
};

/**
 * Shared BoardPoint lockup: the official transparent logo mark on its own, or
 * paired with the BoardPoint wordmark and optional tagline.
 *
 * The mark keeps its original proportions via `resizeMode="contain"` and a
 * container-driven size, so it never stretches, crops or overflows on either
 * Expo Web or native.
 */
export function BoardPointLogo({
  size = 40,
  width,
  height,
  showWordmark = false,
  tagline,
  color = colors.textPrimary,
  taglineColor = colors.textSecondary,
  wordmarkSize,
  taglineSize,
  taglineLetterSpacing = 1.2,
  gap = 10,
  orientation = 'row',
  style,
  wordmarkStyle,
  taglineStyle,
  accessibilityLabel,
}: BoardPointLogoProps) {
  const markWidth = width ?? size;
  const markHeight = height ?? size;
  const stacked = orientation === 'stacked';
  const resolvedWordmarkSize = wordmarkSize ?? Math.max(12, Math.round(size * 0.5));
  const resolvedTaglineSize = taglineSize ?? Math.max(9, Math.round(resolvedWordmarkSize * 0.44));

  return (
    <View
      style={[stacked ? styles.stacked : styles.row, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? (showWordmark ? 'BoardPoint' : 'BoardPoint logo')}
    >
      <Image
        source={boardPointLogo}
        style={[styles.mark, { width: markWidth, height: markHeight }]}
        resizeMode="contain"
        accessible={false}
      />

      {showWordmark ? (
        <View
          style={[
            styles.copy,
            stacked ? styles.copyStacked : styles.copyRow,
            { marginLeft: stacked ? 0 : gap, marginTop: stacked ? gap : 0 },
          ]}
        >
          <Text
            style={[
              styles.wordmark,
              { fontSize: resolvedWordmarkSize, color },
              stacked && styles.wordmarkStacked,
              wordmarkStyle,
            ]}
            numberOfLines={1}
          >
            BoardPoint
          </Text>
          {tagline ? (
            <Text
              style={[
                styles.tagline,
                {
                  fontSize: resolvedTaglineSize,
                  letterSpacing: taglineLetterSpacing,
                  color: taglineColor,
                },
                stacked && styles.taglineStacked,
                taglineStyle,
              ]}
              numberOfLines={1}
            >
              {tagline}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
