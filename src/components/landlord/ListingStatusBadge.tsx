import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ListingStatus } from '@/services/landlordData';
import { colors, fonts } from '@/theme';

type Props = {
  status: ListingStatus;
  moderation?: string | null;
};

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const STATUS_META: Record<ListingStatus, { bg: string; text: string; icon: IconName }> = {
  Published: { bg: colors.successBg, text: colors.successText, icon: 'checkmark-circle' },
  Draft: { bg: colors.badgeBg, text: colors.badgeText, icon: 'create-outline' },
  Inactive: { bg: colors.beige, text: colors.textSecondary, icon: 'pause-circle-outline' },
  Archived: { bg: colors.infoBg, text: colors.infoText, icon: 'archive-outline' },
};

/** Pill showing a listing's lifecycle status (Draft, Published, Inactive, Archived). */
export function ListingStatusBadge({ status, moderation }: Props) {
  const label = status === 'Published' && moderation && moderation !== 'clear'
    ? moderation.replace(/_/g, ' ') : status;
  const meta = STATUS_META[status] ?? STATUS_META.Draft;
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]} accessibilityRole="text">
      <Ionicons name={meta.icon} size={12} color={meta.text} />
      <Text style={[styles.text, { fontFamily: fonts.regular, color: meta.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  text: {
    fontSize: 11,
    fontWeight: '700', fontFamily: fonts.bold,
  },
});
