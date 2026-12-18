import { colors } from './colors';

/**
 * Palette for the landlord flow — reuses the official BoardPoint renter
 * palette (`src/theme/colors.ts`) so both flows share one look.
 */
export const landlordColors = {
  background: colors.background,
  surface: colors.surface,
  surfacePressed: colors.surfacePressed,
  primary: colors.primary,
  primaryPressed: colors.primaryPressed,
  onPrimary: colors.onPrimary,
  textPrimary: colors.textPrimary,
  textSecondary: colors.textSecondary,
  border: colors.border,
  borderStrong: colors.borderStrong,
  decorativeShape: colors.decorativeCircle,
  iconStrong: colors.textPrimary,
} as const;
