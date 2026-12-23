import { useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts, radii, shadows, spacing } from '@/theme';

export type CompactSelectOption = {
  label: string;
  value: string;
};

type Props = {
  label: string;
  value: string;
  options: CompactSelectOption[];
  onSelect: (value: string) => void;
  placeholder?: string;
  /** Stretch to the full row instead of the 2-column filter grid. */
  fullWidth?: boolean;
  disabled?: boolean;
  error?: string;
  helperText?: string;
};

/**
 * Compact dropdown for 2-column responsive filter grids and stacked forms on
 * Properties, Tenants, and Finances screens.
 */
export function CompactSelectField({
  label,
  value,
  options,
  onSelect,
  placeholder = 'All',
  fullWidth = false,
  disabled = false,
  error,
  helperText,
}: Props) {
  const [open, setOpen] = useState(false);
  const selected = options.find((opt) => opt.value === value);

  return (
    <View style={[styles.wrap, fullWidth && styles.wrapFull]}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      <Pressable
        onPress={() => {
          if (!disabled) { Keyboard.dismiss(); setOpen(true); }
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.trigger,
          disabled && styles.triggerDisabled,
          error ? styles.triggerError : null,
          pressed && !disabled && styles.triggerPressed,
        ]}
      >
        <Text
          style={[styles.value, !selected && styles.placeholder]}
          numberOfLines={1}
        >
          {selected?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
      </Pressable>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {!error && helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView style={styles.backdrop}>
          <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel={`Close ${label} filter`}
          />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onSelect(option.value);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    style={({ pressed }) => [
                      styles.option,
                      isSelected && styles.optionSelected,
                      pressed && styles.optionPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.optionTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                    {isSelected ? (
                      <Ionicons name="checkmark" size={17} color={colors.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable onPress={() => setOpen(false)} accessibilityRole="button"><Text style={styles.sheetTitle}>Cancel</Text></Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 136,
  },
  wrapFull: {
    width: '100%',
    flexBasis: 'auto',
    flexGrow: 0,
    minWidth: 0,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    backgroundColor: colors.ivory,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.subtle,
  },
  triggerPressed: {
    backgroundColor: colors.surfacePressed,
  },
  triggerDisabled: {
    opacity: 0.55,
  },
  triggerError: {
    borderColor: colors.error,
  },
  value: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  placeholder: {
    color: colors.textDisabled,
  },
  errorText: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.error,
    marginTop: 4,
  },
  helperText: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 15,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 52, 37, 0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    maxHeight: '68%',
    padding: spacing.sm,
    backgroundColor: colors.ivory,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.floating,
  },
  sheetTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.textPrimary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  scroll: {
    flexShrink: 1,
    maxHeight: 340,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
  },
  optionSelected: {
    backgroundColor: colors.selectedBg,
  },
  optionPressed: {
    backgroundColor: colors.surfacePressed,
  },
  optionText: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textPrimary,
    marginRight: 8,
  },
  optionTextSelected: {
    fontFamily: fonts.semibold,
  },
});
