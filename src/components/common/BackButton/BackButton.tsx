import { Platform, Pressable, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/theme';
import type { Href } from 'expo-router';
import { goBackOr } from '@/utils/navigation';

type Props = {
  onPress?: () => void;
  fallback?: Href;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/**
 * Standardized elevated ivory rounded-square back button (44x44) for all
 * supporting screens across renter and landlord workflows.
 */
export function BackButton({ onPress, fallback = '/', disabled, accessibilityLabel = 'Go back' }: Props) {
  return (
    <Pressable
      onPress={onPress ?? (() => goBackOr(fallback))}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons name="arrow-back" size={22} color="#4A3425" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: 'rgba(74, 52, 37, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 3px 10px rgba(74, 52, 37, 0.12)' } as object)
      : {
          shadowColor: colors.darkBrown,
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.12,
          shadowRadius: 8,
          elevation: 3,
        }),
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
});
