import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import { colors, fonts, shadows, spacing } from '@/theme';

const webBlurStyle: ViewStyle | undefined = Platform.select<ViewStyle | undefined>({
  web: {
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
  } as unknown as ViewStyle,
  default: undefined,
});

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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

  section: {
    marginTop: spacing.xl,
  },

  loading: {
    marginTop: spacing.xl,
    alignItems: 'center',
  },

  list: {
    gap: spacing.sm,
  },

  maintenanceAction: {
    marginTop: spacing.md,
  },

  emptyText: {
    marginTop: spacing.sm,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },

  content: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: spacing.md,
  },

  bottomNavContainer: {
    paddingBottom: spacing.xl + 12,
  },
});