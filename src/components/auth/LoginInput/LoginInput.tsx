import { useState } from 'react';
import type { ComponentProps } from 'react';
import {
  Text,
  TextInput,
  View,
  type TextInputProps
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors
} from '@/theme';
import { FieldFeedback } from '../FieldFeedback/FieldFeedback';
import { styles } from './LoginInput.styles';

type Props = TextInputProps & {
  label: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  error?: string;
  helperText?: string;
  successText?: string;
  /** Renders a success checkmark when the value is valid. */
  valid?: boolean;
};

export function LoginInput({
  label,
  icon = 'mail-outline',
  error,
  helperText,
  successText,
  valid = false,
  onFocus,
  onBlur,
  style,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);
  const showValid = valid && !error;

  const handleFocus: NonNullable<TextInputProps['onFocus']> = (event) => {
    setFocused(true);
    onFocus?.(event);
  };

  const handleBlur: NonNullable<TextInputProps['onBlur']> = (event) => {
    setFocused(false);
    onBlur?.(event);
  };

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.field,
          showValid && styles.fieldValid,
          focused && styles.fieldFocused,
          error ? styles.fieldError : null,
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={error ? colors.error : focused ? colors.primary : colors.textDisabled}
          style={styles.icon}
        />
        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={colors.textDisabled}
          selectionColor={colors.primary}
          underlineColorAndroid="transparent"
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest}
        />
        {showValid ? (
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={colors.successText}
            style={styles.trailingIcon}
            accessibilityElementsHidden
          />
        ) : null}
      </View>
      <FieldFeedback error={error} successText={successText} helperText={helperText} />
    </View>
  );
}
