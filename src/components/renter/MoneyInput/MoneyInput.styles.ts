import { Platform, StyleSheet, type TextStyle } from 'react-native';
import { colors, spacing, radii, fonts, shadows } from '@/theme';
import { webFieldBorderColor } from '@/styles/webInput';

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
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.glassStrong,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: webFieldBorderColor(colors.glassBorder),
    ...shadows.subtle,
  },
  fieldError: {
    borderColor: colors.error,
  },
  peso: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.primary,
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
    ...webInputReset,
  },
});
