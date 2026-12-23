import { Platform, type ViewStyle } from 'react-native';

/**
 * Use one shadow renderer per surface. Android elevation follows the native
 * rounded outline; adding a boxShadow also allocates a layered background.
 */
export const shadows: Record<'card' | 'subtle' | 'floating', ViewStyle> = {
  card: {
    boxShadow: Platform.OS === 'android' ? undefined : '0 8px 24px rgba(74, 52, 37, 0.06)',
    elevation: 3,
  },
  subtle: {
    boxShadow: Platform.OS === 'android' ? undefined : '0 4px 14px rgba(74, 52, 37, 0.04)',
    elevation: 1,
  },
  floating: {
    boxShadow: Platform.OS === 'android' ? undefined : '0 10px 30px rgba(74, 52, 37, 0.10)',
    elevation: 6,
  },
};
