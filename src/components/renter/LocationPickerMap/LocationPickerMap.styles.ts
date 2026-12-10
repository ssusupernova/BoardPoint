import { StyleSheet } from 'react-native';
import { colors, fonts, radii, shadows } from '@/theme';

export const styles = StyleSheet.create({
  container: {
    height: 292,
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassStrong,
    position: 'relative',
    ...shadows.card,
  },
  tile: {
    position: 'absolute',
    width: 256,
    height: 256,
  },
  radiusLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  radiusCircle: {
    backgroundColor: 'rgba(152, 197, 226, 0.22)',
    borderWidth: 2,
    borderColor: 'rgba(152, 197, 226, 0.90)',
  },
  centerPinWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPinBadge: {
    transform: [{ translateY: -17 }],
    alignItems: 'center',
  },
  centerPinDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(74, 52, 37, 0.28)',
    marginTop: -4,
  },
  controlsColumn: {
    position: 'absolute',
    right: 12,
    top: 12,
    gap: 8,
    zIndex: 10,
  },
  attribution: {
    position: 'absolute',
    left: 10,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255, 253, 249, 0.86)',
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.textPrimary,
  },
});
