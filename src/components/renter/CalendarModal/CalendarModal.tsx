import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/theme';
import {
  MONTH_NAMES,
  WEEKDAY_LABELS,
  buildMonthGrid,
  formatDisplayDate,
  parseISODate,
  toISODate,
} from '@/utils/date';
import { styles } from './CalendarModal.styles';

type Props = {
  visible: boolean;
  /** Selected ISO date (yyyy-mm-dd), or null. */
  value: string | null;
  onSelect: (iso: string) => void;
  onClose: () => void;
  /** Shows Cancel/Apply footer so a date is only committed on Apply. */
  showActions?: boolean;
  /** Highlights a full billing-period range around the selected date. */
  rangeStart?: string | null;
  rangeEnd?: string | null;
  /** When set, taps build a start/end range instead of a single date. */
  selectionMode?: 'single' | 'range';
  onSelectRange?: (startISO: string, endISO: string) => void;
  /** Override "today" for deterministic highlighting. */
  todayISO?: string;
};

/**
 * Mounts the calendar body only while open, so every open starts from the
 * latest selected value without resetting state inside an effect.
 */
export function CalendarModal(props: Props) {
  if (!props.visible) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={props.onClose}>
      <CalendarBody {...props} />
    </Modal>
  );
}

export function CalendarBody({
  value,
  onSelect,
  onClose,
  showActions = false,
  rangeStart = null,
  rangeEnd = null,
  selectionMode = 'single',
  onSelectRange,
  todayISO,
}: Omit<Props, 'visible'>) {
  const today = parseISODate(todayISO ?? null) ?? new Date();
  const todayKey = toISODate(today);
  const initialAnchor =
    (selectionMode === 'range' ? parseISODate(rangeStart) : parseISODate(value)) ?? today;

  const [navigated, setNavigated] = useState({
    year: initialAnchor.getFullYear(),
    month: initialAnchor.getMonth(),
  });
  const [draft, setDraft] = useState<string | null>(value);
  const [rangeDraft, setRangeDraft] = useState<{ start: string | null; end: string | null }>({
    start: rangeStart,
    end: rangeEnd,
  });
  const [hovered, setHovered] = useState<string | null>(null);

  const view = navigated;
  const weeks = buildMonthGrid(view.year, view.month);

  const activeStart =
    selectionMode === 'range' ? rangeDraft.start : rangeStart ?? null;
  const activeEnd = selectionMode === 'range' ? rangeDraft.end : rangeEnd ?? null;
  const confirmable = selectionMode === 'range' ? !!rangeDraft.start : !!draft;

  const close = () => {
    setHovered(null);
    onClose();
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1);
    setNavigated({ year: next.getFullYear(), month: next.getMonth() });
  };

  const shiftYear = (delta: number) => {
    setNavigated({ year: view.year + delta, month: view.month });
  };

  const isoForDay = (day: number) => toISODate(new Date(view.year, view.month, day));

  const isSelectedDay = (iso: string) => selectionMode === 'single' && draft === iso;
  const isStart = (iso: string) => !!activeStart && activeStart === iso;
  const isEnd = (iso: string) => !!activeEnd && activeEnd === iso;
  const isEndpoint = (iso: string) => isStart(iso) || isEnd(iso);
  const inRange = (iso: string) =>
    !!activeStart && !!activeEnd && iso >= activeStart && iso <= activeEnd;

  // Preview the range while the user hovers over a potential end date.
  const hoverRangeEnd =
    selectionMode === 'range' && rangeDraft.start && !rangeDraft.end ? hovered : null;
  const inHoverRange = (iso: string) =>
    !!hoverRangeEnd &&
    !!rangeDraft.start &&
    ((iso >= rangeDraft.start && iso <= hoverRangeEnd) ||
      (iso >= hoverRangeEnd && iso <= rangeDraft.start));

  const pressDay = (iso: string) => {
    if (selectionMode === 'range') {
      if (!rangeDraft.start || rangeDraft.end) {
        setRangeDraft({ start: iso, end: null });
        return;
      }
      if (iso < rangeDraft.start) {
        setRangeDraft({ start: iso, end: rangeDraft.start });
      } else {
        setRangeDraft({ start: rangeDraft.start, end: iso });
      }
      return;
    }
    if (showActions) {
      setDraft(iso);
      return;
    }
    onSelect(iso);
    close();
  };

  const apply = () => {
    if (selectionMode === 'range') {
      if (!rangeDraft.start) return;
      const end = rangeDraft.end ?? rangeDraft.start;
      if (onSelectRange) onSelectRange(rangeDraft.start, end);
      else onSelect(rangeDraft.start);
      close();
      return;
    }
    if (draft) onSelect(draft);
    close();
  };

  const rangeSummary = (() => {
    const start = rangeDraft.start;
    const end = rangeDraft.end;
    if (!start) return 'Tap a start date, then an end date';
    if (!end) return `Start ${formatDisplayDate(start)} · tap an end date`;
    return `Start ${formatDisplayDate(start)} · End ${formatDisplayDate(end)}`;
  })();

  return (
      <SafeAreaView style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close calendar" />
        <ScrollView keyboardShouldPersistTaps="handled" style={styles.card} contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <View style={styles.navGroup}>
              <Pressable
                onPress={() => shiftYear(-1)}
                accessibilityRole="button"
                accessibilityLabel="Previous year"
                style={({ pressed }) => [styles.navButton, pressed && styles.navPressed]}
              >
                <Ionicons name="play-skip-back" size={14} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => shiftMonth(-1)}
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                style={({ pressed }) => [styles.navButton, pressed && styles.navPressed]}
              >
                <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
              </Pressable>
            </View>
            <Text style={styles.headerTitle}>
              {MONTH_NAMES[view.month]} {view.year}
            </Text>
            <View style={styles.navGroup}>
              <Pressable
                onPress={() => shiftMonth(1)}
                accessibilityRole="button"
                accessibilityLabel="Next month"
                style={({ pressed }) => [styles.navButton, pressed && styles.navPressed]}
              >
                <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => shiftYear(1)}
                accessibilityRole="button"
                accessibilityLabel="Next year"
                style={({ pressed }) => [styles.navButton, pressed && styles.navPressed]}
              >
                <Ionicons name="play-skip-forward" size={14} color={colors.textPrimary} />
              </Pressable>
            </View>
          </View>

          {selectionMode === 'range' ? (
            <Text style={styles.rangeSummary} numberOfLines={2}>
              {rangeSummary}
            </Text>
          ) : null}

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
                const iso = isoForDay(day);
                const selectedDay = isSelectedDay(iso);
                const endpoint = isEndpoint(iso);
                const ranged = !endpoint && inRange(iso);
                const hoverRanged = !endpoint && !ranged && inHoverRange(iso);
                const isToday = iso === todayKey;
                return (
                  <Pressable
                    key={`day-${day}`}
                    onPress={() => pressDay(iso)}
                    onHoverIn={() => setHovered(iso)}
                    onHoverOut={() => setHovered((prev) => (prev === iso ? null : prev))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: endpoint || selectedDay }}
                    accessibilityLabel={`${day} ${MONTH_NAMES[view.month]} ${view.year}`}
                    style={({ pressed }) => [
                      styles.dayCell,
                      ranged && styles.dayInRange,
                      hoverRanged && styles.dayHoverRange,
                      (endpoint || selectedDay) && styles.daySelected,
                      isToday && !endpoint && !selectedDay && styles.dayToday,
                      pressed && !endpoint && !selectedDay && styles.dayPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        ranged && styles.dayTextInRange,
                        (endpoint || selectedDay) && styles.dayTextSelected,
                        isToday && !endpoint && !selectedDay && styles.dayTextToday,
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}

          {showActions || selectionMode === 'range' ? (
            <View style={styles.footer}>
              <Pressable
                onPress={close}
                accessibilityRole="button"
                style={({ pressed }) => [styles.footerButton, pressed && styles.navPressed]}
              >
                <Text style={styles.footerButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={apply}
                disabled={!confirmable}
                accessibilityRole="button"
                accessibilityState={{ disabled: !confirmable }}
                style={({ pressed }) => [
                  styles.footerButton,
                  styles.footerPrimary,
                  !confirmable && styles.footerDisabled,
                  pressed && confirmable && styles.footerPrimaryPressed,
                ]}
              >
                <Text style={styles.footerPrimaryText}>Apply</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
  );
}
