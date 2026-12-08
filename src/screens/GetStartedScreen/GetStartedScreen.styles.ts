import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import { colors, fonts, radii } from '@/theme';

const webOverlayBlur = Platform.select<ViewStyle | undefined>({
  web: {
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
  } as unknown as ViewStyle,
  default: undefined,
});

export const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#2B1E16',
  },
  photo: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topVeil: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
  },
  topBar: {
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 14,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 253, 249, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
  },
  brandName: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  spacer: {
    flex: 1,
  },
  overlayOuter: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 10,
  },
  overlayGlass: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: 'hidden',
    backgroundColor: 'rgba(54, 37, 25, 0.44)',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255, 253, 249, 0.22)',
    ...webOverlayBlur,
  },
  overlayInner: {
    paddingTop: 30,
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  headline: {
    fontFamily: fonts.semibold,
    fontSize: 31,
    lineHeight: 38,
    color: colors.ivory,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 12,
    maxWidth: 290,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: 'rgba(255, 253, 249, 0.88)',
    textAlign: 'center',
  },
  ctaButton: {
    marginTop: 26,
    width: '90%',
    height: 56,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 22px rgba(38, 22, 12, 0.28)',
    elevation: 4,
  },
  ctaPressed: {
    backgroundColor: colors.primaryPressed,
    transform: [{ scale: 0.99 }],
  },
  ctaText: {
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.ivory,
    letterSpacing: 0.2,
  },
  signInRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  signInPrompt: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: 'rgba(255, 253, 249, 0.82)',
  },
  signInAction: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: colors.cream,
    textDecorationLine: 'underline',
  },
  signInPressed: {
    opacity: 0.72,
  },
});
