import { StyleSheet } from 'react-native';
import { colors, fonts, radii, shadows, spacing } from '@/theme';

export const styles = StyleSheet.create({
  summary: {
    marginTop: spacing.md,
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  table: {
    marginTop: spacing.lg,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 253, 249, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    ...shadows.subtle,
  },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(253, 236, 216, 0.6)',
  },
  th: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(74, 52, 37, 0.08)',
  },
  trPressed: {
    backgroundColor: 'rgba(253, 236, 216, 0.5)',
  },
  td: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textPrimary,
  },
  colDate: {
    flex: 1.1,
  },
  colDesc: {
    flex: 1.4,
  },
  colType: {
    flex: 0.9,
  },
  colAmount: {
    flex: 1,
    fontFamily: fonts.semibold,
  },
  alignRight: {
    textAlign: 'right',
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.lg,
  },
  pageArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 253, 249, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    ...shadows.subtle,
  },
  pageNumber: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 8,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 253, 249, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.72)',
  },
  pageNumberActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pageNumberText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.textPrimary,
  },
  pageNumberTextActive: {
    color: colors.onPrimary,
  },
  pagePressed: {
    opacity: 0.72,
  },
  pageDisabled: {
    opacity: 0.4,
  },
  ellipsis: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.textSecondary,
    paddingHorizontal: 2,
  },
  missing: {
    marginTop: spacing.lg,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  state: {
    marginTop: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  stateText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  stateAction: {
    marginTop: spacing.sm,
  },
});
