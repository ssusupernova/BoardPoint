import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import { colors, fonts, layout, radii, shadows, spacing } from '@/theme';

const webBlurStyle = Platform.select<ViewStyle | undefined>({
  web: {
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
  } as unknown as ViewStyle,
  default: undefined,
});

export const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: layout.contentPaddingHorizontal,
  },
  inner: {
    width: '100%',
    maxWidth: layout.contentMaxWidth,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 50,
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 19,
    color: colors.textPrimary,
  },
  headerSpacer: {
    width: 44,
    height: 44,
  },
  galleryWrap: {
    marginTop: spacing.md,
    height: 272,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.cream,
    position: 'relative',
    ...shadows.card,
  },
  gallerySlide: {
    height: 272,
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  favoriteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 253, 249, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  dotsRow: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 253, 249, 0.50)',
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.ivory,
  },
  titleSection: {
    marginTop: spacing.lg,
  },
  titlePriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 22,
    lineHeight: 29,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  priceWrap: {
    alignItems: 'flex-end',
  },
  price: {
    fontFamily: fonts.semibold,
    fontSize: 20,
    color: colors.primary,
  },
  perMonth: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  locationRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  locationText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  description: {
    marginTop: 10,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  stripWrap: {
    marginTop: spacing.lg,
  },
  stripCard: {
    minHeight: 52,
    borderRadius: radii.lg,
  },
  stripContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  stripItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 8,
  },
  stripLabel: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  stripSep: {
    width: 1,
    height: 18,
    backgroundColor: 'rgba(74, 52, 37, 0.14)',
    marginHorizontal: 4,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: colors.textPrimary,
    marginBottom: 10,
  },
  landlordRow: {
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  landlordMeta: {
    flex: 1,
  },
  landlordName: {
    fontFamily: fonts.medium,
    fontSize: 14.5,
    color: colors.textPrimary,
  },
  landlordRole: {
    marginTop: 1,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  addressLine: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
    marginBottom: 10,
  },
  noCoordsBox: {
    padding: 14,
    borderRadius: radii.lg,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  noCoordsText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  rulesList: {
    gap: 8,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleText: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  stickyOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.glassStrong,
    borderTopWidth: 1,
    borderTopColor: colors.glassBorder,
    paddingHorizontal: layout.contentPaddingHorizontal,
    paddingTop: 12,
    overflow: 'hidden',
    ...webBlurStyle,
  },
  stickyInner: {
    width: '100%',
    maxWidth: layout.contentMaxWidth,
    alignSelf: 'center',
  },
  closedNotice: {
    marginBottom: 8,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  state: {
    marginTop: spacing.xxl,
    alignItems: 'center',
    gap: spacing.md,
  },
  stateText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  viewerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 14, 10, 0.94)',
    justifyContent: 'center',
  },
  viewerClose: {
    position: 'absolute',
    right: 18,
    zIndex: 10,
  },
  viewerImage: {
    width: '100%',
    height: '80%',
  },
});
