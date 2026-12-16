import { StyleSheet } from 'react-native';
import { colors, fonts, radii, shadows, spacing } from '@/theme';

export const styles = StyleSheet.create({
  card: {
    marginTop: spacing.sm,
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.card,
  },
  cover: {
    height: 112,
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
    ...shadows.subtle,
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
  avatarRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: colors.ivory,
    overflow: 'hidden',
    backgroundColor: colors.ivory,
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
  body: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  name: {
    marginTop: spacing.sm,
    fontFamily: fonts.semibold,
    fontSize: 21,
    lineHeight: 28,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  username: {
    marginTop: 2,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  badgeWrap: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  editWrap: {
    marginTop: spacing.md,
  },
});
