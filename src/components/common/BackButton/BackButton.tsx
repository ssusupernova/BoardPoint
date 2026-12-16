import { Platform, Pressable, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/theme';

type Props = {
  onPress: () => void;
  accessibilityLabel?: string;
};

/**
 * Standardized elevated ivory rounded-square back button (42x42) for all
 * supporting screens across renter and landlord workflows.
 */
export function BackButton({ onPress, accessibilityLabel = 'Go back' }: Props) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.ivory,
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
