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
    overflow: 'hidden',
  },
  fieldError: {
    borderColor: colors.error,
  },
  peso: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.textSecondary,
    marginRight: 6,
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
    marginRight: 8,
    includeFontPadding: false,
    textAlignVertical: 'center',
    ...webInputReset,
  },
  icon: {
    flexShrink: 0,
    lineHeight: 18,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginTop: 6,
    lineHeight: 18,
  },
});
