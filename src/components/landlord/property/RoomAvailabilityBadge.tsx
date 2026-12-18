import { StyleSheet, Text, View } from 'react-native';
import type { RoomAvailability } from '@/services/landlordData';
import { colors, fonts } from '@/theme';

type Props = {
  availability: RoomAvailability;
};

const META: Record<RoomAvailability, { bg: string; text: string }> = {
  Available: { bg: colors.successBg, text: colors.successText },
  Occupied: { bg: colors.badgeBg, text: colors.badgeText },
  Reserved: { bg: colors.infoBg, text: colors.infoText },
  Maintenance: { bg: colors.beige, text: colors.textSecondary },
};

/** Pill showing a room's availability (Available, Occupied, Reserved, Maintenance). */
export function RoomAvailabilityBadge({ availability }: Props) {
  const meta = META[availability] ?? META.Available;
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]} accessibilityRole="text">
      <Text style={[styles.text, { fontFamily: fonts.regular, color: meta.text }]}>{availability}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  text: {
    fontSize: 11,
    fontWeight: '700', fontFamily: fonts.bold,
  },
});
