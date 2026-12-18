import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DateField } from '@/components/renter/DateField/DateField';
import { FieldError } from '@/components/renter/FieldError/FieldError';
import { MoneyInput } from '@/components/renter/MoneyInput/MoneyInput';
import {
  OCCUPANT_OPTIONS,
  ROOM_TYPE_OPTIONS,
  type ChecklistErrors,
  type ChecklistForm,
} from '@/services/checklist';
import { colors } from '@/theme';
import { styles } from './EssentialsSection.styles';

type Props = {
  form: ChecklistForm;
  errors: ChecklistErrors;
  onPatch: (patch: Partial<ChecklistForm>) => void;
};

export function EssentialsSection({ form, errors, onPatch }: Props) {
  const occupantIndex = Math.max(
    0,
    OCCUPANT_OPTIONS.findIndex((option) => option.value === form.occupants),
  );
  const currentOccupant = OCCUPANT_OPTIONS[occupantIndex] ?? OCCUPANT_OPTIONS[0];
  const canDecrement = occupantIndex > 0;
  const canIncrement = occupantIndex < OCCUPANT_OPTIONS.length - 1;

  return (
    <View>
      <View style={styles.budgetRow}>
        <View style={styles.budgetSlot}>
          <MoneyInput
            label="Minimum budget"
            value={form.minRent}
            onChangeText={(minRent) => onPatch({ minRent })}
            error={errors.minRent}
          />
        </View>
        <View style={styles.budgetSlot}>
          <MoneyInput
            label="Maximum budget"
            value={form.maxRent}
            onChangeText={(maxRent) => onPatch({ maxRent })}
            error={errors.maxRent}
          />
        </View>
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>Room type</Text>
        <View style={styles.roomTypeRow}>
          {ROOM_TYPE_OPTIONS.map((option) => {
            const active = form.roomType === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => onPatch({ roomType: option.value })}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={option.label}
                style={[styles.roomPill, active && styles.roomPillActive]}
              >
                <Ionicons
                  name={option.value === 'private' ? 'bed-outline' : 'people-outline'}
                  size={18}
                  color={active ? colors.primary : colors.textSecondary}
                />
                <Text style={[styles.roomPillText, active && styles.roomPillTextActive]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <FieldError error={errors.roomType} />
      </View>

      <View style={styles.block}>
        <View style={styles.stepperCard}>
          <Text style={styles.stepperLabel}>Occupants</Text>
          <View style={styles.stepperControls}>
            <Pressable
              onPress={() => {
                if (canDecrement) {
                  onPatch({ occupants: OCCUPANT_OPTIONS[occupantIndex - 1].value });
                }
              }}
              disabled={!canDecrement}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Decrease occupants"
              accessibilityState={{ disabled: !canDecrement }}
              style={({ pressed }) => [
                styles.stepButton,
                pressed && canDecrement && styles.stepButtonPressed,
                !canDecrement && styles.stepButtonDisabled,
              ]}
            >
              <Ionicons name="remove" size={18} color={colors.textPrimary} />
            </Pressable>

            <Text style={styles.stepValue}>{currentOccupant.label}</Text>

            <Pressable
              onPress={() => {
                if (canIncrement) {
                  onPatch({ occupants: OCCUPANT_OPTIONS[occupantIndex + 1].value });
                }
              }}
              disabled={!canIncrement}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Increase occupants"
              accessibilityState={{ disabled: !canIncrement }}
              style={({ pressed }) => [
                styles.stepButton,
                pressed && canIncrement && styles.stepButtonPressed,
                !canIncrement && styles.stepButtonDisabled,
              ]}
            >
              <Ionicons name="add" size={18} color={colors.textPrimary} />
            </Pressable>
          </View>
        </View>
        <FieldError error={errors.occupants} />
      </View>

      <View style={styles.block}>
        <DateField
          label="Earliest move-in date"
          value={form.moveInDate}
          onChange={(moveInDate) => onPatch({ moveInDate })}
          error={errors.moveInDate}
        />
      </View>
    </View>
  );
}
