import { Platform, Switch, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '@/theme';

type Props = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessible?: boolean;
  importantForAccessibility?: 'auto' | 'yes' | 'no' | 'no-hide-descendants';
  style?: StyleProp<ViewStyle>;
};

/**
 * Standardized BoardPoint toggle switch using official palette tokens:
 * - Enabled track: #BF7E46 (`colors.primary`)
 * - Disabled track: #DDD5CB (`colors.switchTrackDisabled`)
 * - Thumb (native & web active): #FFFDF9 (`colors.ivory`)
 */
export function BoardPointSwitch({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
  accessible,
  importantForAccessibility,
  style,
}: Props) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{
        false: colors.switchTrackDisabled,
        true: colors.primary,
      }}
      thumbColor={colors.ivory}
      ios_backgroundColor={colors.switchTrackDisabled}
      accessibilityLabel={accessibilityLabel}
      accessible={accessible}
      importantForAccessibility={importantForAccessibility}
      style={style}
      {...(Platform.OS === 'web'
        ? ({ activeThumbColor: colors.ivory } as object)
        : undefined)}
    />
  );
}
