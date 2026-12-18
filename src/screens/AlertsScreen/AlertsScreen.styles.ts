import { StyleSheet } from 'react-native';
import { colors, fonts, spacing } from '@/theme';

export const styles = StyleSheet.create({
  headerActionMuted: {
    opacity: 0.4,
  },
  filters: {
    marginTop: spacing.sm,
  },
  group: {
    marginTop: spacing.xl,
  },
  groupLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    letterSpacing: 0.2,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  list: {
    gap: spacing.sm,
  },
  emptyText: {
    marginTop: spacing.xl,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  state: {
    marginTop: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  stateAction: {
    marginTop: spacing.sm,
  },
});
