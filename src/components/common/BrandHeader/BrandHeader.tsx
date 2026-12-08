import type { ReactNode } from 'react';
import { View } from 'react-native';
import { colors } from '@/theme';
import { BoardPointLogo } from '@/components/common/BoardPointLogo/BoardPointLogo';
import { styles } from './BrandHeader.styles';

/** Colors the wordmark needs; lets alternate palettes (e.g. landlord) reuse it. */
export type BrandPalette = {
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
  md: { logo: 48, brand: 26, subtitle: 11, tracking: 1.6 },
  sm: { logo: 44, brand: 25, subtitle: 10, tracking: 1.4 },
} as const;

const DEFAULT_PALETTE: BrandPalette = {
  brand: colors.textPrimary,
  subtitle: colors.textSecondary,
};

/** Shared BoardPoint wordmark: the official logo mark, brand name and strap-line. */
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
        <BoardPointLogo
          size={s.logo}
          showWordmark
          tagline={subtitle}
          color={palette.brand}
          taglineColor={palette.subtitle}
          wordmarkSize={s.brand}
          taglineSize={s.subtitle}
          taglineLetterSpacing={s.tracking}
          gap={size === 'sm' ? 10 : 12}
        />
      </View>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </View>
  );
}
