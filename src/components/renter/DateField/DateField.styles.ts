import { StyleSheet } from 'react-native';
import { colors, spacing, radii, fonts, shadows } from '@/theme';

export const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 54,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.glassStrong,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.subtle,
  },
  fieldError: {
    borderColor: colors.error,
  },
  fieldPressed: {
    backgroundColor: colors.surfacePressed,
  },
  value: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
    marginRight: 8,
    includeFontPadding: false,
  },
  icon: {
    flexShrink: 0,
    lineHeight: 18,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  placeholder: {
    color: colors.textDisabled,
  },
});
