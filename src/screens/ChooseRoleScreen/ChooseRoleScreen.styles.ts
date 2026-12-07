import { StyleSheet } from 'react-native';
import { colors, fonts, radii, shadows, spacing } from '@/theme';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  inner: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    flex: 1,
  },
  heading: {
    marginTop: spacing.xxl + 4,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 28,
    lineHeight: 36,
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 12,
    fontFamily: fonts.regular,
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  section: {
    marginTop: 32,
  },
  sectionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.textPrimary,
    letterSpacing: -0.1,
    marginBottom: 14,
  },
  rolesRow: {
    flexDirection: 'row',
    gap: 14,
  },
  actions: {
    marginTop: spacing.xl,
  },
  continueButton: {
    height: 54,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    ...shadows.subtle,
  },
  continueButtonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  continueButtonText: {
    fontFamily: fonts.medium,
    fontSize: 15.5,
    color: colors.onPrimary,
    letterSpacing: 0.2,
  },
  spacer: {
    flex: 1,
    minHeight: spacing.xxl,
  },
});
