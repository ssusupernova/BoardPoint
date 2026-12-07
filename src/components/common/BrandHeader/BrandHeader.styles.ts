import { StyleSheet } from 'react-native';
import { fonts, spacing } from '@/theme';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  copy: {
    marginLeft: spacing.md,
    flexShrink: 1,
  },
  brand: {
    fontFamily: fonts.semibold,
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 1,
    fontFamily: fonts.medium,
  },
  trailing: {
    marginLeft: 'auto',
    paddingLeft: spacing.md,
  },
});
