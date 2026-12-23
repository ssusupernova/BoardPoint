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
  chevron: {
    flexShrink: 0,
    lineHeight: 18,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  placeholder: {
    color: colors.textDisabled,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginTop: 6,
    lineHeight: 18,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 52, 37, 0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    maxHeight: '72%',
    padding: spacing.sm,
    backgroundColor: colors.ivory,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.floating,
  },
  optionsScroll: {
    flexShrink: 1,
    maxHeight: 360,
  },
  sheetTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.textPrimary,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
  },
  optionSelected: {
    backgroundColor: colors.selectedBg,
  },
  optionPressed: {
    backgroundColor: colors.surfacePressed,
  },
  optionLabel: {
    flexShrink: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
  },
  optionLabelSelected: {
    fontFamily: fonts.semibold,
    color: colors.textPrimary,
  },
});
