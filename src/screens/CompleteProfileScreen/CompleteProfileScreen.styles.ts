import { StyleSheet } from 'react-native';
import { colors, fonts, radii, screenScaffold, spacing } from '@/theme';

export const styles = StyleSheet.create({
  ...screenScaffold,
  welcome: {
    marginTop: spacing.lg,
  },
  accountCard: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  accountMeta: {
    flex: 1,
  },
  accountName: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  accountEmail: {
    marginTop: 2,
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  fields: {
    marginTop: spacing.xl,
    gap: spacing.lg,
  },
  actions: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  spacer: {
    flex: 1,
    minHeight: spacing.xl,
  },
  signOutButton: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  signOutText: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: colors.primary,
  },
  signOutDisabled: {
    opacity: 0.5,
  },
});
