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
    paddingHorizontal: 16,
  },
  capsule: {
    width: '100%',
    maxWidth: 460,
    height: 62,
    borderRadius: radii.full,
    backgroundColor: 'rgba(74, 52, 37, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 253, 249, 0.22)',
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
    height: 54,
  },
  itemPressed: {
    opacity: 0.76,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: 'rgba(191, 126, 70, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(191, 126, 70, 0.55)',
  },
  centerControl: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 253, 249, 0.90)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px rgba(34, 21, 13, 0.25)',
    elevation: 4,
  },
  centerControlActive: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  badge: {
    position: 'absolute',
    top: -1,
    right: -1,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.ivory,
  },
  badgeText: {
    fontFamily: fonts.semibold,
    fontSize: 8.5,
    lineHeight: 10,
    color: colors.ivory,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 9.5,
    lineHeight: 12,
    color: 'rgba(255, 253, 249, 0.78)',
    textAlign: 'center',
  },
  labelActive: {
    fontFamily: fonts.medium,
    color: colors.cream,
  },
});
