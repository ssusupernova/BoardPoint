import {
  useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors
} from '@/theme';
import { FieldError } from '@/components/renter/FieldError/FieldError';
import { styles } from './SelectField.styles';

type Option = {
  label: string;
  value: string;
};

type Props = {
  label: string;
  value: string;
  options: Option[];
  placeholder: string;
  onSelect: (value: string) => void;
  error?: string;
};

export function SelectField({ label, value, options, placeholder, onSelect, error }: Props) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  const close = () => setOpen(false);

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={() => { Keyboard.dismiss(); setOpen(true); }}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        style={({ pressed }) => [
          styles.field,
          error ? styles.fieldError : null,
          pressed && styles.fieldPressed,
        ]}
      >
        <Text style={[styles.value, !selected && styles.placeholder]} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Text>
        <Ionicons
          name="chevron-down"
          size={18}
          color={colors.textSecondary}
          style={styles.chevron}
        />
      </Pressable>
      <FieldError error={error} />

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <SafeAreaView style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close options" accessibilityRole="button" />
          <View style={styles.sheet} accessibilityViewIsModal>
            <Text style={styles.sheetTitle}>{label}</Text>
            <ScrollView
              style={styles.optionsScroll}
              showsVerticalScrollIndicator
              keyboardShouldPersistTaps="handled"
            >
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onSelect(option.value);
                      close();
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={option.label}
                    style={({ pressed }) => [
                      styles.option,
                      isSelected && styles.optionSelected,
                      pressed && styles.optionPressed,
                    ]}
                  >
                    <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                      {option.label}
                    </Text>
                    {isSelected ? (
                      <Ionicons name="checkmark" size={18} color={colors.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable onPress={close} accessibilityRole="button"><Text style={styles.sheetTitle}>Cancel</Text></Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

