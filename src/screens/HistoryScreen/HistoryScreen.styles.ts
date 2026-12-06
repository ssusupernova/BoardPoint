import { StyleSheet } from 'react-native';
import { colors, fonts, spacing } from '@/theme';

export const styles = StyleSheet.create({
  summary: {
    marginTop: spacing.md,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  list: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  missing: {
    marginTop: spacing.lg,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  state: {
    marginTop: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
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
