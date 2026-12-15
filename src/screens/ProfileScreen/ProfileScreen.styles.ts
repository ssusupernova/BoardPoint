import { StyleSheet } from 'react-native';
import { card, colors, fonts, radii, shadows, spacing } from '@/theme';

export const styles = StyleSheet.create({
  identityCard: {
    marginTop: spacing.sm,
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: colors.ivory,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    ...shadows.card,
  },
  cover: {
    height: 108,
    position: 'relative',
    overflow: 'hidden',
  },
  coverImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  coverGradient: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    padding: spacing.md,
  },
  coverWatermark: {
    position: 'absolute',
    right: -18,
    bottom: -26,
  },
  coverCamera: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 253, 249, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  controlPressed: {
    opacity: 0.72,
  },
  avatarRow: {
    marginTop: -42,
    paddingHorizontal: spacing.lg,
  },
  avatarWrap: {
    width: 84,
    height: 84,
  },
  avatarCamera: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.ivory,
  },
  identityBody: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  name: {
    marginTop: spacing.sm,
    fontFamily: fonts.bold,
    fontSize: 21,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  username: {
    marginTop: 3,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  verifyBadge: {
    marginTop: spacing.sm,
    flexDirection: 'row',
  },
  editWrap: {
    marginTop: spacing.md,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  panel: {
    ...card,
    paddingVertical: spacing.sm,
  },
  tenancyName: {
    paddingTop: spacing.sm,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  tenancyUnit: {
    marginTop: 3,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  signOut: {
    marginTop: spacing.xl,
  },
});
