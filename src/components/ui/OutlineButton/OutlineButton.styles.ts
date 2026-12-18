import { StyleSheet } from 'react-native';
import { colors, fonts, radii, shadows } from '@/theme';

export const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: 'rgba(191, 126, 70, 0.45)',
    backgroundColor: colors.glassStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    ...shadows.subtle,
  },
  buttonPressed: {
    backgroundColor: colors.surfacePressed,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  icon: {
    marginRight: 2,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 14.5,
    color: colors.primary,
    letterSpacing: 0.2,
  },
});
