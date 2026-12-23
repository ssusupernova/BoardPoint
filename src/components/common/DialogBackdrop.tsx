import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Keep the dismiss target behind the panel, outside its scroll responder. */
export function DialogBackdrop({ children, onDismiss, style }: {
  children: ReactNode;
  onDismiss?: () => void;
  style: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView style={style}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Dismiss dialog"
        disabled={!onDismiss} onPress={onDismiss} />
      <ScrollView style={{ flexGrow: 0, width: '100%' }} contentContainerStyle={{ alignItems: 'center' }}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
