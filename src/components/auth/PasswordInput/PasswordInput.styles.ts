import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import { colors, spacing, radii, fonts } from '@/theme';

/**
 * Web-only field polish: ease border/shadow changes and suppress the blue
 * tap highlight some mobile browsers paint over form controls.
 */
const webFieldStyle =
  Platform.OS === 'web'
    ? ({
        transitionProperty: 'border-color, box-shadow',
        transitionDuration: '160ms',
        transitionTimingFunction: 'ease',
        WebkitTapHighlightColor: 'transparent',
      } as unknown as ViewStyle)
    : {};

/**
 * Web-only reset: browsers paint a blue highlight on tap and a blue/yellow
 * background on autofill. The inset shadow keeps the input painted with the
 * same warm surface colour as the wrapper, so focus/autofill never change it.
 */
const webInputBackgroundReset =
  Platform.OS === 'web'
    ? ({
        backgroundColor: 'transparent',
        WebkitTapHighlightColor: 'transparent',
        boxShadow: `inset 0 0 0 1000px ${colors.ivory}`,
      } as unknown as ViewStyle)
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
    borderColor: colors.glassBorder,
    boxShadow: '0 4px 14px rgba(74, 52, 37, 0.04)',
    ...webFieldStyle,
  },
  fieldFocused: {
    borderColor: colors.primary,
    boxShadow: `0 0 0 3px ${colors.focusRing}`,
  },
  fieldValid: {
    borderColor: colors.successBorder,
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
  validIcon: {
    flexShrink: 0,
    marginLeft: 8,
    lineHeight: 20,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  eyeButton: {
    flexShrink: 0,
    width: 32,
    height: 32,
    marginLeft: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
  eyeIcon: {
    lineHeight: 20,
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
    outlineWidth: 0,
    outlineColor: 'transparent',
    outlineStyle: 'solid',
    ...webInputBackgroundReset,
  },
});
