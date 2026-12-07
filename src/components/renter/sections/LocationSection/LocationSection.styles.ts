import { Platform, StyleSheet, type TextStyle } from 'react-native';
import { colors, spacing, radii, fonts } from '@/theme';


/** Web-only: remove browser default focus outline; keep container styling. */
const webInputReset =
  Platform.OS === 'web'
    ? ({
        outlineStyle: 'solid',
        outlineWidth: 0,
        outlineColor: 'transparent',
        boxShadow: 'none',
      } as unknown as TextStyle)
    : {};
export const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldError: {
    borderColor: colors.error,
  },
  icon: {
    flexShrink: 0,
    marginRight: 10,
    lineHeight: 18,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  input: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    height: '100%',
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
    ...webInputReset,
  },
  locationButton: {
    marginTop: spacing.sm,
    height: 46,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  locationButtonIcon: {
    flexShrink: 0,
    lineHeight: 18,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  locationButtonPressed: {
    backgroundColor: colors.surfacePressed,
  },
  locationButtonDisabled: {
    opacity: 0.6,
  },
  locationLabel: {
    flexShrink: 1,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textPrimary,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  mapWrap: {
    marginTop: spacing.md,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
    marginTop: 6,
  },
  radiusWrap: {
    marginTop: spacing.lg,
  },
});
