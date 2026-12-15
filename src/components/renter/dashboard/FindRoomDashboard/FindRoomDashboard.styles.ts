import { StyleSheet } from 'react-native';
import { colors, fonts, radii, spacing } from '@/theme';

export const styles = StyleSheet.create({
  reminderCard: {
    marginTop: spacing.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reminderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reminderIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.glassCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderCopy: {
    flex: 1,
  },
  reminderTitle: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  reminderSub: {
    marginTop: 1,
    fontFamily: fonts.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  reminderCta: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    minHeight: 34,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
  reminderCtaText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.ivory,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 19,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  seeAllButton: {
    paddingVertical: 4,
    paddingHorizontal: 4,
    minHeight: 32,
    justifyContent: 'center',
  },
  seeAllText: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.primary,
  },
  carouselContent: {
    gap: 14,
    paddingRight: 8,
  },
  loading: {
    marginTop: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  loadingText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyInline: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  browseAllWrap: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
  },
});
