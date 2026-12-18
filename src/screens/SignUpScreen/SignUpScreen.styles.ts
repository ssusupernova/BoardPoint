import { StyleSheet } from 'react-native';
import { colors, fonts, radii, spacing, screenScaffold } from '@/theme';

export const styles = StyleSheet.create({
  ...screenScaffold,
  roleBadgeRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radii.full,
    backgroundColor: colors.beige,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  roleBadgeText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.textPrimary,
  },
  roleBadgeChange: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.primary,
    marginLeft: 4,
    textDecorationLine: 'underline',
  },
  welcome: {
    marginTop: spacing.md,
  },
  fields: {
    marginTop: spacing.xl,
    gap: spacing.lg,
  },
  emergencyHeader: {
    marginTop: spacing.xs,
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
  actions: {
    marginTop: spacing.xl,
    gap: spacing.lg,
  },
  spacer: {
    flex: 1,
    minHeight: spacing.xl,
  },
});
