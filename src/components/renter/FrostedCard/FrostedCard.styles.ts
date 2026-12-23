import { Platform, StyleSheet, type ViewStyle } from 'react-native';

const webBlurStyle = Platform.select<ViewStyle | undefined>({
  web: {
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
  } as unknown as ViewStyle,
  default: undefined,
});

export const styles = StyleSheet.create({
  base: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    boxShadow: Platform.OS === 'android' ? undefined : '0 4px 16px rgba(80, 58, 45, 0.05)',
    elevation: 2,
  },
  webGlass: {
    backgroundColor: 'rgba(255, 253, 249, 0.74)',
    borderColor: 'rgba(255, 255, 255, 0.85)',
    ...webBlurStyle,
  },
  nativeGlass: {
    backgroundColor: 'rgba(255, 253, 249, 0.55)',
    borderColor: 'rgba(255, 255, 255, 0.85)',
  },
  opaqueFallback: {
    backgroundColor: '#FFFDF9',
    borderColor: 'rgba(237, 224, 210, 0.9)',
  },
});
