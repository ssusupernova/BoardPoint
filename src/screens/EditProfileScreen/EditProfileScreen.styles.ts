import { StyleSheet } from 'react-native';
import { card, colors, fonts, radii, shadows, spacing } from '@/theme';
import { webFieldBorderColor } from '@/styles/webInput';

export const styles = StyleSheet.create({
  hero: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  avatarWrap: {
    width: 96,
    height: 96,
  },
  avatarRing: {
    borderRadius: 48,
    padding: 3,
    backgroundColor: colors.ivory,
    ...shadows.card,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ivory,
  },
  changePhoto: {
    marginTop: spacing.sm,
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.primary,
  },
  changePhotoPressed: {
    opacity: 0.7,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.textSecondary,
    letterSpacing: 0.2,
  },
  card: {
    ...card,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  field: {
    gap: 8,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  input: {
    minHeight: 50,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: webFieldBorderColor(colors.border),
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
  },
  inputReadonly: {
    backgroundColor: colors.surfacePressed,
    color: colors.textSecondary,
  },
  inputFocused: {
    borderColor: colors.primary,
  },
  readonlyValue: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.textSecondary,
  },
  readonlyBox: {
    minHeight: 50,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    backgroundColor: colors.surfacePressed,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  helper: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  emergencyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  emergencyIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.selectedBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  emergencyHint: {
    marginTop: 2,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  error: {
    marginTop: spacing.md,
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.error,
  },
  submit: {
    marginTop: spacing.xl,
  },
  note: {
    marginTop: spacing.md,
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
