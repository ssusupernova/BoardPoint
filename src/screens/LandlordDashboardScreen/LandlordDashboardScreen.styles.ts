import { colors, fonts, radii, shadows, spacing } from '@/theme';
import { Platform, StyleSheet, type ViewStyle } from 'react-native';

type WebBlurStyle = ViewStyle & {
  backdropFilter?: string;
  WebkitBackdropFilter?: string;
};

const webBlurStyle: WebBlurStyle | undefined = Platform.select<WebBlurStyle | undefined>({
  web: {
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
  },
  default: undefined,
});

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: spacing.md,
  },

  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },

  loadingText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },

  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },

  profileCopy: {
    flex: 1,
  },

  username: {
    fontFamily: fonts.semibold,
    fontSize: 16.5,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },

  subtitle: {
    marginTop: 1,
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
  },

  shortcutsRow: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },

  shortcutItem: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
  },

  shortcutPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },

  shortcutCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...shadows.subtle,
    ...webBlurStyle,
  },

  shortcutLabel: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textPrimary,
    textAlign: 'center',
  },

  errorText: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.errorBg,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 17,
    color: colors.error,
  },

  section: {
    marginTop: spacing.xl,
  },

  propertyScroller: {
    marginTop: spacing.sm,
    paddingRight: spacing.md,
    gap: spacing.md,
  },

  propertyCard: {
    width: 244,
    borderRadius: radii.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    overflow: 'hidden',
    ...shadows.card,
  },

  propertyMedia: {
    height: 132,
    backgroundColor: colors.peach,
    position: 'relative',
  },

  propertyImage: {
    width: '100%',
    height: '100%',
  },

  propertyPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.beige,
  },

  propertyPlaceholderText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },

  propertyStatus: {
    position: 'absolute',
    top: 10,
    left: 10,
  },

  propertyManage: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    ...shadows.subtle,
  },

  propertyManagePressed: {
    backgroundColor: colors.primaryPressed,
  },

  propertyManageText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.onPrimary,
  },

  propertyBody: {
    padding: spacing.md,
    gap: 6,
  },

  propertyName: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },

  propertyLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  propertyLocation: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
  },

  propertyMetaRow: {
    marginTop: 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },

  propertyMetaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: colors.beige,
  },

  propertyMetaText: {
    fontFamily: fonts.medium,
    fontSize: 9.5,
    color: colors.textSecondary,
  },

  propertyEmpty: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.subtle,
  },

  propertyEmptyIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.beige,
    alignItems: 'center',
    justifyContent: 'center',
  },

  propertyEmptyCopy: {
    flex: 1,
    gap: 2,
  },

  propertyEmptyTitle: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: colors.textPrimary,
  },

  propertyEmptyText: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 16,
    color: colors.textSecondary,
  },

  statsGrid: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  statCard: {
    flexBasis: '47%',
    flexGrow: 1,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.card,
    gap: 3,
    ...shadows.subtle,
  },

  statLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },

  statValue: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },

  statCaption: {
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 14,
    color: colors.textSecondary,
  },

  chartCard: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.card,
    ...shadows.subtle,
  },

  chartLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  occupiedDot: {
    backgroundColor: colors.primary,
  },

  availableDot: {
    backgroundColor: colors.infoText,
  },

  legendText: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.textSecondary,
  },

  chartScroller: {
    paddingTop: spacing.md,
    paddingRight: spacing.sm,
    gap: spacing.lg,
  },

  chartGroup: {
    width: 62,
    alignItems: 'center',
  },

  chartBars: {
    height: 88,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },

  chartBar: {
    width: 16,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },

  occupiedBar: {
    backgroundColor: colors.primary,
  },

  availableBar: {
    backgroundColor: colors.infoText,
  },

  chartLabel: {
    width: 62,
    marginTop: 7,
    fontFamily: fonts.medium,
    fontSize: 10,
    color: colors.textPrimary,
    textAlign: 'center',
  },

  chartCounts: {
    marginTop: 1,
    fontFamily: fonts.regular,
    fontSize: 9.5,
    color: colors.textSecondary,
  },

  overviewGrid: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  overviewCard: {
    flexBasis: '47%',
    flexGrow: 1,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.card,
    gap: 4,
    ...shadows.subtle,
  },

  overviewLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },

  overviewValue: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },

  overviewValueAlert: {
    color: colors.error,
  },

  overviewCaption: {
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 14,
    color: colors.textSecondary,
  },

  list: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },

  attentionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    ...shadows.subtle,
  },

  attentionRowPressed: {
    backgroundColor: colors.surfacePressed,
  },

  attentionIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.beige,
    alignItems: 'center',
    justifyContent: 'center',
  },

  attentionBody: {
    flex: 1,
    gap: 1,
  },

  attentionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.textPrimary,
  },

  attentionDetail: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 15,
    color: colors.textSecondary,
  },

  attentionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },

  attentionActionText: {
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    color: colors.primary,
  },

  requestCard: {
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    gap: spacing.sm,
    ...shadows.subtle,
  },

  requestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  requestRent: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.textPrimary,
  },

  requestActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },

  requestAction: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.full,
    minWidth: 78,
    alignItems: 'center',
  },

  requestApprove: {
    backgroundColor: colors.primary,
  },

  requestDecline: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },

  requestActionPressed: {
    opacity: 0.7,
  },

  requestApproveText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.onPrimary,
  },

  requestDeclineText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.textPrimary,
  },

  emptyText: {
    marginTop: spacing.sm,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },

  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    ...shadows.subtle,
  },

  transactionRowPressed: {
    backgroundColor: colors.surfacePressed,
  },

  transactionIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.beige,
    alignItems: 'center',
    justifyContent: 'center',
  },

  transactionBody: {
    flex: 1,
    gap: 1,
  },

  transactionName: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.textPrimary,
  },

  transactionMeta: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    color: colors.textSecondary,
  },

  transactionRight: {
    alignItems: 'flex-end',
    gap: 1,
  },

  transactionAmount: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.textPrimary,
  },

  transactionStatus: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.textSecondary,
  },

  viewAllTransactions: {
    marginTop: spacing.sm,
  },
});