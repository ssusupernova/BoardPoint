import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts, radii, shadows } from '@/theme';
import { webFieldBorderColor, webInputReset } from '@/styles/webInput';

type Props = TextInputProps & {
  label?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  leadingSlot?: ReactNode;
  trailingSlot?: ReactNode;
  error?: string;
  helperText?: string;
  containerStyle?: StyleProp<ViewStyle>;
};

/** Translucent ivory glass text input with vertically centered icons and validation copy. */
export function GlassInput({
  label,
  icon,
  leadingSlot,
  trailingSlot,
  error,
  helperText,
  containerStyle,
  onFocus,
  onBlur,
  style,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={containerStyle}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          focused && styles.fieldFocused,
          error ? styles.fieldError : null,
        ]}
      >
        {leadingSlot ? (
          <View style={styles.leading}>{leadingSlot}</View>
        ) : icon ? (
          <Ionicons
            name={icon}
            size={20}
            color={error ? colors.error : focused ? colors.primary : colors.textSecondary}
            style={styles.icon}
          />
        ) : null}
        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={colors.textDisabled}
          selectionColor={colors.primary}
          underlineColorAndroid="transparent"
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...rest}
        />
        {trailingSlot ? <View style={styles.trailing}>{trailingSlot}</View> : null}
      </View>
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  field: {
    height: 54,
    borderRadius: radii.md,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: webFieldBorderColor(colors.glassBorder),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    ...shadows.subtle,
  },
  fieldFocused: {
    borderColor: colors.primary,
    boxShadow: '0 0 0 3px rgba(191, 126, 70, 0.16)',
  },
  fieldError: {
    borderColor: colors.error,
  },
  icon: {
    marginRight: 10,
  },
  leading: {
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.regular,
    fontSize: 14.5,
    color: colors.textPrimary,
    paddingVertical: 0,
    ...webInputReset,
  },
  trailing: {
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    marginTop: 6,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.error,
  },
  helperText: {
    marginTop: 6,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
});
