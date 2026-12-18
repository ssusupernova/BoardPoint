import { StyleSheet, Text, View } from 'react-native';
import type { TenantStatus } from '@/services/landlordData';
import { colors, fonts } from '@/theme';

type Props = {
  status: TenantStatus;
};

const META: Record<TenantStatus, { bg: string; text: string }> = {
  Inquiry: { bg: colors.beige, text: colors.textSecondary },
  Requested: { bg: colors.badgeBg, text: colors.badgeText },
  Reserved: { bg: colors.infoBg, text: colors.infoText },
  Active: { bg: colors.successBg, text: colors.successText },
  Declined: { bg: colors.errorBg, text: colors.error },
  Former: { bg: colors.beige, text: colors.textSecondary },
};

/** Pill showing where a person sits in the tenancy lifecycle. */
export function TenantStatusBadge({ status }: Props) {
  const meta = META[status] ?? META.Inquiry;
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]} accessibilityRole="text">
      <Text style={[styles.text, { fontFamily: fonts.regular, color: meta.text }]}>{status}</Text>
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
