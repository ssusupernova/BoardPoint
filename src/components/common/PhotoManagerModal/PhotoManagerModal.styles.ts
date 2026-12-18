import { StyleSheet } from 'react-native';
import { colors, fonts, radii } from '@/theme';

export const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    flexGrow: 0,
    borderRadius: 24,
    backgroundColor: colors.ivory,
    borderWidth: 1,
    borderColor: colors.border,
  },
  content: {
    alignItems: 'center',
    padding: 24,
  },
  iconCircle: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 29,
    backgroundColor: colors.cream,
  },
  title: {
    marginTop: 16,
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  description: {
    marginTop: 6,
    marginBottom: 20,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  primaryButton: {
    width: '100%',
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
    backgroundColor: colors.primary,
  },
  primaryButtonText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.onPrimary,
  },
  removeButton: {
    width: '100%',
    minHeight: 44,
    marginTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
  removeButtonText: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.error,
  },
  cancelButton: {
    width: '100%',
    minHeight: 44,
    marginTop: 12,
    borderRadius: radii.full,
    backgroundColor: '#F5F1EB',
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonPressed: {
    opacity: 0.88,
  },
});
