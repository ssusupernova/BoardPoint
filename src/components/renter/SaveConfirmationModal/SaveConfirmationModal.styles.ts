import { StyleSheet } from 'react-native';
import { colors, spacing, radii, fonts, shadows } from '@/theme';

export const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 52, 37, 0.40)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: 340,
    maxWidth: '100%',
    backgroundColor: colors.glassStrong,
    borderRadius: radii.xxl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    padding: spacing.xl,
    alignItems: 'center',
    ...shadows.floating,
  },
  iconCircle: {
    width: 62,
    height: 62,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 20,
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  buttonWrap: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
  },
  secondaryWrap: {
    marginTop: spacing.sm,
  },
});
