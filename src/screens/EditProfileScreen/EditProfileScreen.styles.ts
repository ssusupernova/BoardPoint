import { Platform, StyleSheet, type TextStyle } from 'react-native';
import { colors, fonts, radii, shadows, spacing } from '@/theme';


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
  form: {
    marginTop: spacing.xl,
    gap: spacing.lg,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  avatarRowPressed: {
    opacity: 0.8,
  },
  avatarCopy: {
    flex: 1,
  },
  avatarAction: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.primary,
  },
  avatarHint: {
    marginTop: 3,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  readonly: {
    borderRadius: radii.md,
    backgroundColor: colors.glassCream,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  readonlyLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    letterSpacing: 0.4,
    color: colors.textSecondary,
  },
  readonlyValue: {
    marginTop: 3,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.textPrimary,
  },
  label: {
    marginBottom: 8,
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  fieldHint: {
    marginTop: 6,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  emergencySection: {
    marginTop: spacing.sm,
  },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  sectionHint: {
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.error,
  },
  input: {
    minHeight: 54,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.glassStrong,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
    ...shadows.subtle,
    ...webInputReset,
  },
  submit: {
    marginTop: spacing.sm,
  },
  note: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  link: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.primary,
  },
});
