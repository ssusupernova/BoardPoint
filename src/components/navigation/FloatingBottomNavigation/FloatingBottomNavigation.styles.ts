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
const ICON_TOP = 6;
export const tabOffset = (bottom: number) => Platform.OS === 'android' ? bottom + 12 : Math.max(bottom, 12);
export const tabClearance = (bottom: number) => tabOffset(bottom) + CAPSULE_HEIGHT + 22;

export const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  capsule: {
    width: '100%',
    maxWidth: 460,
    height: CAPSULE_HEIGHT,
    borderRadius: radii.full,
    backgroundColor: Platform.OS === 'android' ? colors.darkBrown : 'rgba(74, 52, 37, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 253, 249, 0.22)',
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 6,
    overflow: 'visible',
    ...shadows.floating,
    ...webBlurStyle,
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    position: 'relative',
  },
  indicatorSlot: {
    position: 'absolute',
    top: ICON_TOP,
    left: 0,
    height: ICON_SLOT_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicator: {
    width: INDICATOR_SIZE,
    height: INDICATOR_SIZE,
    borderRadius: INDICATOR_SIZE / 2,
    backgroundColor: 'rgba(255, 253, 249, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    boxShadow: Platform.OS === 'android' ? undefined : '0 4px 12px rgba(34, 21, 13, 0.22)',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: ICON_TOP,
    zIndex: 1,
    paddingBottom: 6,
    minWidth: 0,
  },
  itemPressed: {
    opacity: 0.76,
  },
  iconSlot: {
    width: INDICATOR_SIZE,
    height: ICON_SLOT_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 24,
    height: 24,
    lineHeight: 24,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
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
  compactLabel: { fontSize: 8 },
});
