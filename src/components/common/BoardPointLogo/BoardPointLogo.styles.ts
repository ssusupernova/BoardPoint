import { StyleSheet } from 'react-native';
import { fonts } from '@/theme';

export const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stacked: {
    alignItems: 'center',
  },
  mark: {
    flexShrink: 0,
  },
  copy: {
    flexShrink: 1,
  },
  copyRow: {
    alignItems: 'flex-start',
  },
  copyStacked: {
    alignItems: 'center',
  },
  wordmark: {
    fontFamily: fonts.extrabold,
    letterSpacing: -0.4,
  },
  tagline: {
    fontFamily: fonts.bold,
    marginTop: 2,
  },
  wordmarkStacked: {
    textAlign: 'center',
  },
  taglineStacked: {
    textAlign: 'center',
  },
});
