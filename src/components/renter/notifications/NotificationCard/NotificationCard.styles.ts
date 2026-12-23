import { Platform, StyleSheet } from 'react-native';
import { colors, fonts, radii, shadows, spacing } from '@/theme';

export const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    backgroundColor: Platform.OS === 'android' ? colors.ivory : 'rgba(255, 253, 249, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    padding: spacing.md,
    ...shadows.subtle,
  },
  cardUnread: {
    borderColor: 'rgba(191, 126, 70, 0.5)',
    backgroundColor: Platform.OS === 'android' ? colors.ivory : 'rgba(255, 253, 249, 0.94)',
  },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.85,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  iconWrapUnread: {
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: 'rgba(191, 126, 70, 0.35)',
  },
  copy: {
    flex: 1,
    flexShrink: 1,
    gap: 2,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  description: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  meta: {
    alignItems: 'flex-end',
    gap: 6,
    maxWidth: 78,
  },
  timestamp: {
    fontFamily: fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.2,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingLeft: 46 + spacing.md,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionPressed: {
    opacity: 0.6,
  },
  actionText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.primary,
  },
});
