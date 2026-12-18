import { StyleSheet } from 'react-native';
import { LANDLORD_THEME } from '@/styles/landlord/styles';
import { webFieldBorderColor, webInputReset } from '@/styles/webInput';
import { colors, fonts } from '@/theme';

export const addressSearchFieldStyles = StyleSheet.create({
  group: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600', fontFamily: fonts.semibold,
    color: LANDLORD_THEME.textPrimary,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 14,
    backgroundColor: LANDLORD_THEME.surface,
    borderRadius: 14,
    borderWidth: 1,
    // Light-blue map accent so the field reads as part of the location form.
    borderColor: webFieldBorderColor(colors.successBorder),
  },
  fieldError: {
    borderColor: colors.error,
  },
  input: { fontFamily: fonts.regular,
    flex: 1,
    minHeight: 24,
    fontSize: 14.5,
    color: LANDLORD_THEME.textPrimary,
    paddingVertical: 0,
    ...webInputReset,
  },
  suggestions: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.successBorder,
    backgroundColor: LANDLORD_THEME.surface,
    overflow: 'hidden',
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: LANDLORD_THEME.borderSubtle,
  },
  suggestionPressed: {
    backgroundColor: LANDLORD_THEME.badgeBlueBg,
  },
  suggestionText: { fontFamily: fonts.regular,
    flex: 1,
    fontSize: 13.5,
    lineHeight: 18,
    color: LANDLORD_THEME.textPrimary,
  },
  hintText: { fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: LANDLORD_THEME.textMuted,
  },
  errorText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600', fontFamily: fonts.semibold,
    color: colors.error,
  },
});
