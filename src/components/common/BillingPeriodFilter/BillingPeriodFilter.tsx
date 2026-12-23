import { useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts, radii, shadows, spacing } from '@/theme';
import { CalendarBody } from '@/components/renter/CalendarModal/CalendarModal';
import { MONTH_ABBRS, formatDisplayDate, toISODate } from '@/utils/date';

export type BillingPeriodSelection =
  | { kind: 'all' }
  | { kind: 'month'; year: number; month: number }
  | { kind: 'range'; start: string; end: string };

type Props = {
  value: BillingPeriodSelection;
  onChange: (value: BillingPeriodSelection) => void;
};

const monthBounds = (year: number, month: number) => ({
  start: toISODate(new Date(year, month, 1)),
  end: toISODate(new Date(year, month + 1, 0)),
});

const rangeForValue = (value: BillingPeriodSelection) => {
  if (value.kind === 'range') return { start: value.start, end: value.end };
  if (value.kind === 'month') return monthBounds(value.year, value.month);
  return { start: null, end: null };
};

export const periodLabel = (value: BillingPeriodSelection) => {
  if (value.kind === 'month') return `${MONTH_ABBRS[value.month]} ${value.year}`;
  if (value.kind === 'range') {
    return `${formatDisplayDate(value.start)} - ${formatDisplayDate(value.end)}`;
  }
  return 'All periods';
};

export function BillingPeriodFilter({ value, onChange }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [draftRange, setDraftRange] = useState<{ start: string | null; end: string | null }>(
    rangeForValue(value)
  );
  const [viewYear, setViewYear] = useState(() =>
    value.kind === 'month' ? value.year : new Date().getFullYear()
  );
  const appliedRef = useRef(false);

  const openSheet = () => {
    setDraftRange(rangeForValue(value));
    setViewYear(value.kind === 'month' ? value.year : new Date().getFullYear());
    setSheetOpen(true);
  };

  const openRange = () => {
    setCalendarOpen(true);
  };

  const closeCalendar = () => {
    setCalendarOpen(false);
    setSheetOpen(!appliedRef.current);
    appliedRef.current = false;
  };

  const applyRange = (start: string, end: string) => {
    appliedRef.current = true;
    onChange({ kind: 'range', start, end });
  };

  return (
    <View>
      <Text style={styles.label}>BILLING PERIOD</Text>
      <Pressable
        onPress={openSheet}
        accessibilityRole="button"
        accessibilityLabel={`Billing period: ${periodLabel(value)}`}
        style={({ pressed }) => [styles.trigger, pressed && styles.triggerPressed]}
      >
        <Ionicons name="calendar-outline" size={16} color={colors.primary} />
        <Text style={styles.triggerText} numberOfLines={2}>
          {periodLabel(value)}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
      </Pressable>

      <Modal
        visible={sheetOpen}
        transparent
        animationType="fade"
        onRequestClose={calendarOpen ? closeCalendar : () => setSheetOpen(false)}
      >
        {calendarOpen ? (
          <CalendarBody value={draftRange.start} onSelect={() => {}} onClose={closeCalendar}
            selectionMode="range" rangeStart={draftRange.start} rangeEnd={draftRange.end}
            onSelectRange={applyRange} />
        ) : (
        <SafeAreaView style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSheetOpen(false)}
            accessibilityLabel="Close billing period filter" />
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.sheet} contentContainerStyle={{ padding: spacing.md }}>
            <Text style={styles.sheetTitle}>Billing period</Text>

            <Pressable
              onPress={() => {
                onChange({ kind: 'all' });
                setSheetOpen(false);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: value.kind === 'all' }}
              style={({ pressed }) => [
                styles.option,
                value.kind === 'all' && styles.optionSelected,
                pressed && styles.optionPressed,
              ]}
            >
              <Text style={styles.optionText}>All periods</Text>
              {value.kind === 'all' ? (
                <Ionicons name="checkmark" size={17} color={colors.primary} />
              ) : null}
            </Pressable>

            <View style={styles.monthHeader}>
              <Pressable
                onPress={() => setViewYear((year) => year - 1)}
                accessibilityRole="button"
                accessibilityLabel="Previous year"
                style={({ pressed }) => [styles.navButton, pressed && styles.optionPressed]}
              >
                <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
              </Pressable>
              <Text style={styles.monthHeaderYear}>{viewYear}</Text>
              <Pressable
                onPress={() => setViewYear((year) => year + 1)}
                accessibilityRole="button"
                accessibilityLabel="Next year"
                style={({ pressed }) => [styles.navButton, pressed && styles.optionPressed]}
              >
                <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.monthGrid}>
              {MONTH_ABBRS.map((month, index) => {
                const selected = value.kind === 'month' && value.year === viewYear && value.month === index;
                return (
                  <Pressable
                    key={month}
                    onPress={() => {
                      onChange({ kind: 'month', year: viewYear, month: index });
                      setSheetOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.monthCell,
                      selected && styles.optionSelected,
                      pressed && styles.optionPressed,
                    ]}
                  >
                    <Text style={[styles.monthCellText, selected && styles.monthCellTextSelected]}>
                      {month}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.divider} />

            <Text style={styles.rangeLabel}>CUSTOM DATE RANGE</Text>
            <Pressable
              onPress={openRange}
              accessibilityRole="button"
              style={({ pressed }) => [styles.rangeButton, pressed && styles.optionPressed]}
            >
              <Ionicons name="calendar-clear-outline" size={16} color={colors.skyBlue} />
              <Text style={styles.rangeButtonText} numberOfLines={1}>
                {draftRange.start && draftRange.end
                  ? `${formatDisplayDate(draftRange.start)} - ${formatDisplayDate(draftRange.end)}`
                  : 'Choose dates'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </Pressable>

            {value.kind !== 'all' ? (
              <Pressable
                onPress={() => {
                  onChange({ kind: 'all' });
                  setSheetOpen(false);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.clearButton, pressed && styles.optionPressed]}
              >
                <Text style={styles.clearText}>Clear filter</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </SafeAreaView>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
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
    gap: 8,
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
  triggerText: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 52, 37, 0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    flexGrow: 0,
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
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.xs,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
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
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  navButton: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthHeaderYear: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: spacing.xs,
  },
  monthCell: {
    width: '31%',
    flexGrow: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  monthCellText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textPrimary,
  },
  monthCellTextSelected: {
    fontFamily: fonts.semibold,
    color: colors.badgeText,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  rangeLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
    letterSpacing: 0.2,
    marginBottom: 4,
  },
  rangeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.ivory,
  },
  rangeButtonText: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  clearButton: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    marginTop: spacing.xs,
  },
  clearText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.error,
  },
});
