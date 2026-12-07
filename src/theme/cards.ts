import type { TextStyle, ViewStyle } from 'react-native';
import { colors } from './colors';
import { radii } from './radius';
import { shadows } from './shadows';
import { spacing } from './spacing';
import { fonts } from './typography';

/**
 * Shared glass card containers so dashboard cards and detail screens stay
 * translucent, layered, and cohesive.
 */

/** Elevated glass card used by hero/summary surfaces. */
export const card: ViewStyle = {
  borderRadius: radii.xl,
  backgroundColor: colors.glassStrong,
  borderWidth: 1,
  borderColor: colors.glassBorder,
  padding: spacing.lg,
  ...shadows.card,
};

/** Lower-elevation glass card used by list/section surfaces. */
export const cardSoft: ViewStyle = {
  borderRadius: radii.lg,
  backgroundColor: colors.glass,
  borderWidth: 1,
  borderColor: colors.glassBorder,
  padding: spacing.lg,
  ...shadows.subtle,
};

/** Uppercase eyebrow text shared by payment, bill and dashboard labels. */
export const uppercaseLabel: TextStyle = {
  fontFamily: fonts.medium,
  fontSize: 12,
  color: colors.textSecondary,
  textTransform: 'uppercase',
  letterSpacing: 0.9,
};
