import { StyleSheet } from 'react-native';
import { colors, fonts, radii, shadows, spacing } from '@/theme';

export const styles = StyleSheet.create({
  budgetRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  budgetSlot: {
    flex: 1,
  },
  block: {
    marginTop: spacing.lg,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  roomTypeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  roomPill: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
    ...shadows.subtle,
  },
  roomPillActive: {
    backgroundColor: colors.glassCream,
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  roomPillText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  roomPillTextActive: {
    color: colors.primary,
  },
  stepperCard: {
    height: 56,
    borderRadius: radii.md,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.subtle,
  },
  stepperLabel: {
    fontFamily: fonts.medium,
    fontSize: 14.5,
    color: colors.textPrimary,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  stepButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.glassCream,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonPressed: {
    opacity: 0.72,
  },
  stepButtonDisabled: {
    opacity: 0.35,
  },
  stepValue: {
    minWidth: 26,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.textPrimary,
  },
});
