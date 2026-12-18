import type { ComponentProps } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors
} from '@/theme';
import { styles } from './PrimaryButton.styles';

type Props = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  /** Trailing icon; defaults to a forward arrow. Pass `null` for a plain capsule. */
  icon?: ComponentProps<typeof Ionicons>['name'] | null;
};

export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  accessibilityLabel,
  icon = 'arrow-forward',
}: Props) {
  const isDisabled = loading || disabled;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        pressed && !isDisabled && styles.buttonPressed,
        isDisabled && styles.buttonDisabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <>
          <Text style={styles.label}>{label}</Text>
          {icon ? (
            <Ionicons name={icon} size={18} color={colors.onPrimary} style={styles.arrow} />
          ) : null}
        </>
      )}
    </Pressable>
  );
}

