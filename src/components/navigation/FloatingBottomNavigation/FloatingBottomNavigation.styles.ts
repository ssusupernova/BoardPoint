import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import { colors, fonts, radii, shadows } from '@/theme';

const webBlurStyle = Platform.select<ViewStyle | undefined>({
  web: {
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
  } as unknown as ViewStyle,
  default: undefined,
});

/**
 * Shared floating capsule geometry.
 *
 * Each destination reserves a fixed 44px icon area followed by a separate label
 * area. The 40px indicator is centred on the icon area only, so it can never
 * overlap the label.
 */
export const INDICATOR_SIZE = 40;
export const ICON_SLOT_HEIGHT = 44;
export const CAPSULE_HEIGHT = 74;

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
    height: CAPSULE_HEIGHT,
    borderRadius: radii.full,
    backgroundColor: 'rgba(74, 52, 37, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 253, 249, 0.22)',
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 6,
    overflow: 'visible',
    ...shadows.floating,
    ...webBlurStyle,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'rgba(255, 253, 249, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    boxShadow: '0 4px 12px rgba(34, 21, 13, 0.22)',
    elevation: 4,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 6,
    paddingBottom: 6,
    minWidth: 0,
  },
  itemPressed: {
    opacity: 0.76,
  },
  iconSlot: {
    width: 40,
    height: ICON_SLOT_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: -7,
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
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: 9.5,
    lineHeight: 12,
    color: 'rgba(255, 253, 249, 0.78)',
    textAlign: 'center',
    width: '100%',
  },
  labelActive: {
    fontFamily: fonts.semibold,
    color: colors.primary,
  },
});
