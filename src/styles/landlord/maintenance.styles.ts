import { StyleSheet } from 'react-native';
import { LANDLORD_THEME } from './styles';
import { colors, fonts } from '@/theme';

export const maintenanceStyles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  pillNeutral: {
    backgroundColor: colors.beige,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillNeutralText: {
    fontSize: 12,
    fontWeight: '700', fontFamily: fonts.bold,
    color: colors.textSecondary,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
    marginBottom: 6,
  },
  filterChip: {
    backgroundColor: LANDLORD_THEME.badgePeachBg,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  filterChipInactive: {
    backgroundColor: LANDLORD_THEME.surface,
    borderWidth: 1,
    borderColor: LANDLORD_THEME.border,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700', fontFamily: fonts.bold,
    color: LANDLORD_THEME.badgePeachText,
  },
  filterChipTextInactive: { fontFamily: fonts.regular,
    color: LANDLORD_THEME.textSecondary,
  },
  listContainer: {
    marginTop: 10,
  },
  issueDescription: {
    fontSize: 14,
    fontWeight: '600', fontFamily: fonts.semibold,
    color: LANDLORD_THEME.textPrimary,
    marginTop: 4,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: LANDLORD_THEME.borderSubtle,
  },
  actionButton: {
    backgroundColor: LANDLORD_THEME.badgePeachBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  actionButtonPressed: {
    opacity: 0.75,
  },
  actionButtonText: {
    fontSize: 11,
    fontWeight: '700', fontFamily: fonts.bold,
    color: LANDLORD_THEME.badgePeachText,
  },
});

export default function MaintenanceStyleRoute() {
  return null;
}
