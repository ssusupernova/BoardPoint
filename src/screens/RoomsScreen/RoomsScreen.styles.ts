
import { colors, fonts, spacing } from '@/theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  summary: {
    marginTop: spacing.md,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },

  sections: {
    marginTop: spacing.lg,
    gap: spacing.xl,
    paddingBottom: spacing.xl,
  },

  section: {
    gap: spacing.md,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.textPrimary,
    flexShrink: 1,
  },

  sectionCount: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },

  horizontalList: {
    gap: 12,
    paddingRight: spacing.lg,
    paddingBottom: spacing.sm,
  },

  state: {
    marginTop: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },

  stateTitle: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.textPrimary,
    textAlign: 'center',
  },

  stateText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  stateAction: {
    marginTop: spacing.sm,
  },
});
