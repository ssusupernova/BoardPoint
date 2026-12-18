import { StyleSheet } from 'react-native';
import { colors, spacing, radii, fonts, shadows } from '@/theme';

export const styles = StyleSheet.create({
  button: {
    height: 54,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    ...shadows.subtle,
  },
  buttonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 15.5,
    color: colors.onPrimary,
    letterSpacing: 0.2,
  },
  arrow: {
    position: 'absolute',
    right: spacing.lg,
  },
});
