import { useState } from 'react';
import { Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors
} from '@/theme';
import { FieldFeedback } from '../FieldFeedback/FieldFeedback';
import { styles } from './PasswordInput.styles';

type Props = TextInputProps & {
  label: string;
  error?: string;
  helperText?: string;
  successText?: string;
  /** Renders a success checkmark when the value is valid. */
  valid?: boolean;
};

export function PasswordInput({
  label,
  error,
  helperText,
  successText,
  valid = false,
  onFocus,
  onBlur,
  style,
  ...rest
}: Props) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const toggle = () => setVisible((v) => !v);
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
          name="lock-closed"
          size={18}
          color={error ? colors.error : focused ? colors.primary : colors.textDisabled}
          style={styles.icon}
        />
        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={colors.textDisabled}
          selectionColor={colors.primary}
          underlineColorAndroid="transparent"
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="password"
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest}
        />
        {showValid ? (
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={colors.successText}
            style={styles.validIcon}
            accessibilityElementsHidden
          />
        ) : null}
        <Pressable
          onPress={toggle}
          hitSlop={8}
          style={styles.eyeButton}
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          accessibilityState={{ selected: visible }}
        >
          <Ionicons
            name={visible ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={focused || visible ? colors.primary : colors.textSecondary}
            style={styles.eyeIcon}
          />
        </Pressable>
      </View>
      <FieldFeedback error={error} successText={successText} helperText={helperText} />
    </View>
  );
}
