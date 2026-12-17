import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/theme';
import { CalendarModal } from '@/components/renter/CalendarModal/CalendarModal';
import { formatDisplayDate } from '@/utils/date';
import { FieldError } from '@/components/renter/FieldError/FieldError';
import { styles } from './DateField.styles';

type Props = {
  label: string;
  /** Selected ISO date (yyyy-mm-dd), or null. */
  value: string | null;
  onChange: (iso: string) => void;
  onRange?: (start: string, end: string) => void;
  error?: string;
  /** Require Apply before committing a date (recommended for forms). */
  showActions?: boolean;
  /** Highlights the surrounding billing period inside the calendar. */
  rangeStart?: string | null;
  rangeEnd?: string | null;
  placeholder?: string;
};

export function DateField({
  label,
  value,
  onChange,
  onRange,
  error,
  showActions = false,
  rangeStart,
  rangeEnd,
  placeholder = 'Choose a date',
}: Props) {
  const [open, setOpen] = useState(false);
  const display = onRange && rangeStart && rangeEnd ? `${formatDisplayDate(rangeStart)} – ${formatDisplayDate(rangeEnd)}` : formatDisplayDate(value);

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${display || 'not chosen'}`}
        style={({ pressed }) => [
          styles.field,
          error ? styles.fieldError : null,
          pressed && styles.fieldPressed,
        ]}
      >
        <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={onRange ? 2 : 1}>
          {value ? display : placeholder}
        </Text>
        <Ionicons
          name="calendar-outline"
          size={18}
          color={colors.textSecondary}
          style={styles.icon}
        />
      </Pressable>
      <FieldError error={error} />

      <CalendarModal
        visible={open}
        value={value}
        onSelect={onChange}
        selectionMode={onRange ? 'range' : 'single'}
        onSelectRange={onRange}
        onClose={() => setOpen(false)}
        showActions={showActions}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
      />
    </View>
  );
}
