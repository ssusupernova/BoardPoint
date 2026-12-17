import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts, radii } from '@/theme';
import {
  MONTH_NAMES,
  WEEKDAY_LABELS,
  buildMonthGrid,
  parseISODate,
  manilaDate, toISODate,
} from '@/utils/date';

type Props = {
  /** Selected ISO date (yyyy-mm-dd), or null. */
  value: string | null;
  onSelect: (iso: string) => void;
};

/**
 * Inline move-in calendar matching the visual design of BoardPoint's original
 * pop-up calendar (`CalendarModal`), embedded inside the Rental Summary screen.
 * Reuses the existing date grid and validation helpers without altering `CalendarModal`.
 */
export function InlineMoveInCalendar({ value, onSelect }: Props) {
  const selected = parseISODate(value);
  const today = parseISODate(manilaDate())!;
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const [navigated, setNavigated] = useState<{ year: number; month: number } | null>(null);
  const anchor = selected ?? today;
  const view = navigated ?? { year: anchor.getFullYear(), month: anchor.getMonth() };

  const shiftMonth = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1);
    setNavigated({ year: next.getFullYear(), month: next.getMonth() });
  };

  const weeks = buildMonthGrid(view.year, view.month);

  const isSelectedDay = (day: number) =>
    !!selected &&
    selected.getFullYear() === view.year &&
    selected.getMonth() === view.month &&
    selected.getDate() === day;

  const isToday = (day: number) =>
    today.getFullYear() === view.year &&
    today.getMonth() === view.month &&
    today.getDate() === day;

  const isPastDay = (day: number) => {
    const candidate = new Date(view.year, view.month, day);
    return candidate < todayStart;
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          onPress={() => shiftMonth(-1)}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          style={({ pressed }) => [styles.navButton, pressed && styles.navPressed]}
        >
          <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>
          {MONTH_NAMES[view.month]} {view.year}
        </Text>
        <Pressable
          onPress={() => shiftMonth(1)}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          style={({ pressed }) => [styles.navButton, pressed && styles.navPressed]}
        >
          <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAY_LABELS.map((label, index) => (
          <View key={`${label}-${index}`} style={styles.cell}>
            <Text style={styles.weekday}>{label}</Text>
          </View>
        ))}
      </View>

      {weeks.map((week, weekIndex) => (
        <View key={`week-${weekIndex}`} style={styles.weekRow}>
          {week.map((day, dayIndex) => {
            if (day === null) {
              return <View key={`empty-${dayIndex}`} style={styles.cell} />;
            }
            const selectedDay = isSelectedDay(day);
            const pastDay = isPastDay(day);
            return (
              <Pressable
                key={`day-${day}`}
                disabled={pastDay}
                onPress={() => onSelect(toISODate(new Date(view.year, view.month, day)))}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedDay, disabled: pastDay }}
                accessibilityLabel={`${day} ${MONTH_NAMES[view.month]} ${view.year}`}
                style={({ pressed }) => [
                  styles.dayCell,
                  selectedDay && styles.daySelected,
                  !selectedDay && isToday(day) && styles.dayToday,
                  pressed && !selectedDay && !pastDay && styles.dayPressed,
                  pastDay && styles.dayDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    selectedDay && styles.dayTextSelected,
                    !selectedDay && isToday(day) && styles.dayTextToday,
                    pastDay && styles.dayTextDisabled,
                  ]}
                >
                  {day}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const CELL = 38;

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: radii.xl,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  navButton: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navPressed: {
    backgroundColor: colors.surfacePressed,
  },
  headerTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15.5,
    color: colors.textPrimary,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cell: {
    width: CELL,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  dayCell: {
    width: CELL,
    height: CELL,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayToday: {
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  dayPressed: {
    backgroundColor: colors.surfacePressed,
  },
  dayDisabled: {
    opacity: 0.35,
  },
  dayText: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  dayTextSelected: {
    fontFamily: fonts.semibold,
    color: colors.ivory,
  },
  dayTextToday: {
    fontFamily: fonts.semibold,
    color: colors.primary,
  },
  dayTextDisabled: {
    color: colors.textDisabled,
  },
});
