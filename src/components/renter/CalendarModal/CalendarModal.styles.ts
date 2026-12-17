import { StyleSheet } from 'react-native';
import { colors, spacing, radii, fonts } from '@/theme';

const CELL = 40;

export const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(66, 43, 31, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: 320,
    flexGrow: 0,
    maxWidth: '100%',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  content: {
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  navGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  navButton: {
    width: 30,
    height: 30,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navPressed: {
    backgroundColor: colors.surfacePressed,
  },
  headerTitle: {
    flexShrink: 1,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  rangeSummary: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  weekRow: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    height: CELL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  dayCell: {
    flex: 1,
    height: CELL,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayInRange: {
    backgroundColor: colors.cream,
    borderRadius: 0,
  },
  dayHoverRange: {
    backgroundColor: colors.beige,
    borderRadius: 0,
  },
  dayToday: {
    borderWidth: 1.5,
    borderColor: colors.skyBlue,
  },
  dayPressed: {
    backgroundColor: colors.surfacePressed,
  },
  dayText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textPrimary,
  },
  dayTextInRange: {
    color: colors.textPrimary,
  },
  dayTextSelected: {
    fontFamily: fonts.semibold,
    color: colors.onPrimary,
  },
  dayTextToday: {
    fontFamily: fonts.semibold,
    color: colors.infoText,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  footerButton: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerButtonText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  footerPrimary: {
    backgroundColor: colors.primary,
  },
  footerPrimaryPressed: {
    backgroundColor: colors.primaryPressed,
  },
  footerDisabled: {
    opacity: 0.45,
  },
  footerPrimaryText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.onPrimary,
  },
});
