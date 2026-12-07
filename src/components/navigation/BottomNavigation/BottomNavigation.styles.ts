import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import { colors, fonts, radii, shadows } from '@/theme';

const webBlurStyle = Platform.select<ViewStyle | undefined>({
  web: {
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
  } as unknown as ViewStyle,
  default: undefined,
});

export const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  capsule: {
    width: '100%',
    maxWidth: 480,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    overflow: 'hidden',
    ...shadows.floating,
    ...webBlurStyle,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    height: 52,
  },
  itemPressed: {
    opacity: 0.72,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleActive: {
    backgroundColor: colors.primary,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 15,
    height: 15,
    borderRadius: 7.5,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.ivory,
  },
  badgeOnActive: {
    backgroundColor: colors.darkBrown,
  },
  badgeText: {
    fontFamily: fonts.semibold,
    fontSize: 9,
    lineHeight: 11,
    color: colors.ivory,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 10,
    letterSpacing: 0,
    textAlign: 'center',
    color: colors.textSecondary,
  },
  labelActive: {
    fontFamily: fonts.medium,
    color: colors.textPrimary,
  },
});
