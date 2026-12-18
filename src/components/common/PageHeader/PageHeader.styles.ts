import { StyleSheet } from 'react-native';
import { colors, fonts, spacing } from '@/theme';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
  },
  spacer: {
    width: 44,
    height: 44,
  },
  copy: {
    flex: 1,
    flexShrink: 1,
  },
  copyCentered: {
    alignItems: 'center',
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 23,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  titleCentered: {
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 2,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  trailing: {
    flexShrink: 0,
  },
});
