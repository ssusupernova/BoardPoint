import type { ReactNode } from 'react';
import {
  Platform,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassBackground } from '@/components/glass';
import { styles } from './ScreenContainer.styles';

type Props = {
  children: ReactNode;
  /** When false the children render in a plain flex container (no scrolling). */
  scroll?: boolean;
  maxWidth?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
};

/**
 * Standard full-screen scaffold: layered ivory/sky/cream glassmorphism
 * canvas, dark status bar, safe-area padding, and centered 520px-max column.
 */
export function ScreenContainer({
  children,
  scroll = true,
  maxWidth,
  contentContainerStyle,
  style,
}: Props) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + 16,
    paddingBottom: insets.bottom + 32,
    paddingLeft: insets.left + 16,
    paddingRight: insets.right + 16,
  };
  const innerStyle = maxWidth ? [styles.inner, { maxWidth }] : styles.inner;

  return (
    <GlassBackground style={[styles.root, style]}>
      <StatusBar style="dark" />
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.content, padding, contentContainerStyle]}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          removeClippedSubviews={false}
        >
          <View style={innerStyle}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[styles.staticContent, padding, contentContainerStyle]}>
          <View style={innerStyle}>{children}</View>
        </View>
      )}
    </GlassBackground>
  );
}
