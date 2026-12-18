import { StyleSheet } from 'react-native';
import { colors, fonts } from '@/theme';

export const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 2,
  },
  icon: {
    marginTop: 1,
  },
  text: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  helper: {
    color: colors.textSecondary,
  },
  error: {
    color: colors.error,
  },
  success: {
    color: colors.successText,
  },
});
