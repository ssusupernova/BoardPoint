import { StyleSheet } from 'react-native';
import { colors, fonts, radii, shadows, spacing } from '@/theme';

export const styles = StyleSheet.create({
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
  photoCard: {
    marginTop: spacing.md,
    height: 172,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.cream,
    position: 'relative',
    ...shadows.card,
  },
  photo: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  photoGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 108,
  },
  photoOverlay: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  photoCopy: {
    flex: 1,
  },
  photoTitle: {
    fontFamily: fonts.semibold,
    fontSize: 16.5,
    color: colors.ivory,
  },
  photoLocRow: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  photoLocation: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: 'rgba(255, 253, 249, 0.88)',
  },
  photoPricePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(74, 52, 37, 0.60)',
    borderWidth: 1,
    borderColor: 'rgba(255, 253, 249, 0.25)',
  },
  photoPriceText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.ivory,
  },
  calendarSection: {
    marginTop: spacing.lg,
  },
  sectionLabel: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  summaryCard: {
    marginTop: spacing.md,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    gap: 12,
  },
  summaryKey: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  summaryValue: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  summaryPrice: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(74, 52, 37, 0.08)',
  },
  errorWrap: {
    marginTop: spacing.md,
  },
  ctaWrap: {
    marginTop: spacing.lg,
  },
  priceCaption: {
    marginTop: 10,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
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
});
