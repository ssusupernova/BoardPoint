import type { ViewStyle } from 'react-native';

/**
 * Soft diffused elevation tokens for glass cards and floating pills.
 */
export const shadows: Record<'card' | 'subtle' | 'floating', ViewStyle> = {
  card: {
    boxShadow: '0 8px 24px rgba(74, 52, 37, 0.06)',
    elevation: 3,
  },
  subtle: {
    boxShadow: '0 4px 14px rgba(74, 52, 37, 0.04)',
    elevation: 1,
  },
  floating: {
    boxShadow: '0 10px 30px rgba(74, 52, 37, 0.10)',
    elevation: 6,
  },
};
