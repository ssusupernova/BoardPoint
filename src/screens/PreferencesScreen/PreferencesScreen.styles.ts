import { StyleSheet } from 'react-native';
import { colors, fonts, layout, radii, spacing } from '@/theme';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ivory,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: layout.contentPaddingHorizontal,
  },
  inner: {
    width: '100%',
    maxWidth: layout.contentMaxWidth,
    alignSelf: 'center',
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandText: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  stepCounter: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  progressWrap: {
    marginTop: spacing.md,
  },
  stepHead: {
    marginTop: spacing.lg,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 24,
    lineHeight: 31,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 6,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  bannerWrap: {
    marginTop: spacing.md,
  },
  body: {
    marginTop: spacing.lg,
    flex: 1,
  },
  reviewCard: {
    paddingVertical: 4,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  reviewCopy: {
    flex: 1,
  },
  reviewLabel: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  reviewValue: {
    marginTop: 3,
    fontFamily: fonts.medium,
    fontSize: 14.5,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  editAction: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: colors.glassCream,
    minHeight: 30,
    justifyContent: 'center',
  },
  editActionText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.primary,
  },
  reviewDivider: {
    height: 1,
    backgroundColor: 'rgba(74, 52, 37, 0.08)',
    marginHorizontal: 18,
  },
  footer: {
    marginTop: spacing.xl,
  },
});
