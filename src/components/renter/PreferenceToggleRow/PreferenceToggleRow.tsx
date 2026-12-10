import { useRef, type ComponentProps } from 'react';
import { Platform, Pressable, Switch, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/theme';
import { styles } from './PreferenceToggleRow.styles';

const TRACK_ENABLED = '#BF7E46';
const TRACK_DISABLED = 'rgba(74, 52, 37, 0.18)';
const THUMB_WHITE = '#FFFDF9';
const TOGGLE_DEBOUNCE_MS = 80;

type Props = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  checked: boolean;
  onValueChange: (nextValue: boolean) => void;
  showDivider?: boolean;
};

/** Settings-style preference row with leading outline icon and synchronized switch. */
export function PreferenceToggleRow({
  icon,
  label,
  checked,
  onValueChange,
  showDivider = false,
}: Props) {
  const lastToggleAtRef = useRef(0);

  const handleChange = (nextValue: boolean) => {
    const now = Date.now();
    if (now - lastToggleAtRef.current < TOGGLE_DEBOUNCE_MS) return;
    if (nextValue === checked) return;
    lastToggleAtRef.current = now;
    onValueChange(nextValue);
  };

  return (
    <>
      <Pressable
        onPress={() => handleChange(!checked)}
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked }}
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      >
        <View style={styles.leading}>
          <Ionicons
            name={icon}
            size={22}
            color={checked ? TRACK_ENABLED : colors.textSecondary}
          />
          <Text style={styles.label}>{label}</Text>
        </View>

        <View
          pointerEvents={Platform.OS === 'web' ? 'none' : 'auto'}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <Switch
            value={checked}
            onValueChange={handleChange}
            trackColor={{ false: TRACK_DISABLED, true: TRACK_ENABLED }}
            thumbColor={THUMB_WHITE}
            ios_backgroundColor={TRACK_DISABLED}
            accessible={false}
            importantForAccessibility="no"
            style={Platform.OS === 'web' ? styles.webSwitch : undefined}
            {...(Platform.OS === 'web' ? ({ activeThumbColor: THUMB_WHITE } as object) : undefined)}
          />
        </View>
      </Pressable>
      {showDivider ? <View style={styles.divider} /> : null}
    </>
  );
}
