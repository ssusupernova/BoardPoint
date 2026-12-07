import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { BoardPointLogo } from '@/components/common/BoardPointLogo';
import { colors } from '@/theme';
import { styles } from './BrandHeader.styles';

/** Colors the wordmark needs; lets alternate palettes reuse it safely. */
export type BrandPalette = {
  logoBackground: string;
  logoIcon: string;
  brand: string;
  subtitle: string;
};

type Props = {
  /** Small uppercase strap-line under the wordmark. */
  subtitle?: string;
  /** Optional trailing slot (e.g. a profile avatar or icon button). */
  trailing?: ReactNode;
  size?: 'md' | 'sm';
  /** Palette override; defaults to the official BoardPoint dark brown / muted brown colors. */
  palette?: BrandPalette;
};

const SIZES = {
  md: { logo: 46, brand: 23, subtitle: 10.5, tracking: 1.4 },
  sm: { logo: 40, brand: 20, subtitle: 9.5, tracking: 1.2 },
} as const;

const DEFAULT_PALETTE: BrandPalette = {
  logoBackground: colors.ivory,
  logoIcon: colors.primary,
  brand: colors.textPrimary,
  subtitle: colors.textSecondary,
};

/** Shared BoardPoint wordmark using the official logo and Poppins typography. */
export function BrandHeader({
  subtitle = 'RENTAL OPERATIONS, MAPPED',
  trailing,
  size = 'md',
  palette = DEFAULT_PALETTE,
}: Props) {
  const s = SIZES[size];

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <BoardPointLogo size={s.logo} />
        <View style={styles.copy}>
          <Text
            style={[styles.brand, { fontSize: s.brand, color: palette.brand }]}
            numberOfLines={1}
          >
            BoardPoint
          </Text>
          <Text
            style={[
              styles.subtitle,
              { fontSize: s.subtitle, letterSpacing: s.tracking, color: palette.subtitle },
            ]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        </View>
      </View>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </View>
  );
}
