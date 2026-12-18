import { StyleSheet } from 'react-native';
import { colors, fonts } from '@/theme';

export const styles = StyleSheet.create({
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 14,
    backgroundColor: 'transparent',
  },
  rowPressed: {
    backgroundColor: 'rgba(245, 230, 213, 0.35)',
  },
  leading: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  label: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  webSwitch: {
    width: 44,
    height: 24,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(80, 58, 45, 0.08)',
    marginLeft: 54,
    marginRight: 18,
  },
});
