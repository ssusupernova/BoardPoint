import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors } from '@/theme';
import { moneyEdit } from '@/utils/numeric';
import { FieldError } from '@/components/renter/FieldError/FieldError';
import { styles } from './MoneyInput.styles';

type Props = {
  label: string;
  /** Unformatted decimal text, including an in-progress decimal point. */
  value: string;
  onChangeText: (digits: string) => void;
  placeholder?: string;
  error?: string;
};

export function MoneyInput({ label, value, onChangeText, placeholder = '0', error }: Props) {
  const handle: TextInputProps['onChangeText'] = (text) => {
    if (moneyEdit(text)) onChangeText(text);
  };

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, error ? styles.fieldError : null]}>
        <Text style={styles.peso}>₱</Text>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={handle}
          placeholder={placeholder}
          placeholderTextColor={colors.textDisabled}
          keyboardType="decimal-pad"
          inputMode="decimal"
          accessibilityLabel={label}
        />
      </View>
      <FieldError error={error} />
    </View>
  );
}
