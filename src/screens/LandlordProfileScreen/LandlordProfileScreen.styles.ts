
import { StyleSheet } from 'react-native';
import { colors, fonts } from '@/theme';

const C = {
  primary: colors.caramel,
  cream: colors.cream,
  blue: colors.skyBlue,
  ivory: colors.ivory,
  brown: colors.darkBrown,
  background: colors.ivory,
  white: colors.ivory,
  muted: colors.textDisabled,
  border: colors.border,
  danger: colors.error,
  dangerSoft: colors.errorBg,
  success: colors.successText,
};

export const styles = StyleSheet.create({
  // PAGE FOUNDATION

  page: {
    flex: 1,
    backgroundColor: C.background,
    alignItems: 'center',
  },

  mobileContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 460,
    minHeight: 0,
    alignSelf: 'center',
    backgroundColor: C.ivory,
    position: 'relative',
  },

  scrollView: {
    flex: 1,
    width: '100%',
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
  },

  // HEADER

  header: {
    marginBottom: 22,
  },

  pageTitle: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 27,
    color: C.brown,
    lineHeight: 36,
  },

  pageSubtitle: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 11,
    color: C.muted,
    lineHeight: 18,
    marginTop: 2,
  },

  // IDENTITY CARD

  identityCard: {
    backgroundColor: C.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 26,
    overflow: 'hidden',

    shadowColor: C.brown,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },

  cover: {
    width: '100%',
    height: 140,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: C.cream,
  },

  coverImage: {
    width: '100%',
    height: '100%',
  },

  coverCircleOne: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: 'rgba(255,255,255,0.22)',
    top: -130,
    left: -55,
  },

  coverCircleTwo: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.24)',
    right: -70,
    bottom: -110,
  },

  coverCamera: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 37,
    height: 37,
    borderRadius: 18.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,253,249,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
  },

  identityContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 24,
  },

  // PROFILE AVATAR

  avatarContainer: {
    position: 'relative',
    width: 96,
    height: 96,
    marginTop: -48,
    marginBottom: 12,
  },

  avatarBorder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: C.white,
    borderWidth: 5,
    borderColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarCamera: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    right: 0,
    bottom: 0,
    backgroundColor: C.primary,
    borderWidth: 2,
    borderColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fullName: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 21,
    lineHeight: 30,
    color: C.brown,
    textAlign: 'center',
  },

  username: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 12,
    color: C.muted,
    marginTop: 1,
    textAlign: 'center',
  },

  // ROLE BADGE

  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.infoBg,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginTop: 12,
  },

  roleBadgeText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 10,
    color: colors.infoText,
  },

  verificationVerified: {
    backgroundColor: colors.infoBg,
  },

  verificationVerifiedText: { fontFamily: fonts.regular,
    color: colors.infoText,
  },

  verificationPending: {
    backgroundColor: colors.beige,
  },

  verificationPendingText: { fontFamily: fonts.regular,
    color: colors.badgeText,
  },

  verificationUrgent: {
    backgroundColor: C.dangerSoft,
  },

  verificationUrgentText: { fontFamily: fonts.regular,
    color: C.danger,
  },

  verificationNeutral: {
    backgroundColor: colors.beige,
  },

  verificationNeutralText: { fontFamily: fonts.regular,
    color: colors.textSecondary,
  },

  // ACCOUNT NOTICES

  suspendedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(169, 68, 56, 0.30)',
    backgroundColor: C.dangerSoft,
    marginBottom: 16,
  },

  suspendedText: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'Poppins_400Regular',
    fontSize: 11,
    lineHeight: 18,
    color: colors.error,
  },

  unsavedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.beige,
    marginBottom: 16,
  },

  unsavedText: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'Poppins_400Regular',
    fontSize: 11,
    lineHeight: 18,
    color: colors.badgeText,
  },

  unsavedButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: C.primary,
  },

  unsavedButtonText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 11,
    color: C.white,
  },

  // EDIT PROFILE

  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minWidth: 152,
    minHeight: 42,
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.primary,
    backgroundColor: C.ivory,
    marginTop: 18,
  },

  editButtonText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 12,
    color: C.primary,
  },

  // SETTINGS SECTIONS

  settingsSection: {
    marginBottom: 24,
  },

  sectionTitle: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 15,
    color: C.brown,
    marginBottom: 10,
    marginLeft: 2,
  },

  settingsCard: {
    backgroundColor: C.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    overflow: 'hidden',

    shadowColor: C.brown,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.035,
    shadowRadius: 10,
    elevation: 1,
  },

  settingsRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },

  settingsDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },

  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.beige,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  settingLabel: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'Poppins_500Medium',
    fontSize: 12,
    lineHeight: 20,
    color: C.brown,
  },

  // SIGN OUT

  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minHeight: 50,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(169, 68, 56, 0.30)',
    backgroundColor: colors.ivory,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 2,
  },

  signOutText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 13,
    color: C.danger,
  },

  // FOOTER

  footer: {
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 8,
    gap: 4,
  },

  footerBrand: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 13,
    color: colors.textDisabled,
  },

  footerText: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 10,
    color: colors.textDisabled,
    textAlign: 'center',
  },

  // FEEDBACK

  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: C.dangerSoft,
    marginBottom: 16,
  },

  errorText: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'Poppins_400Regular',
    fontSize: 11,
    lineHeight: 18,
    color: C.danger,
  },

  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.successBg,
    marginBottom: 16,
  },

  noticeText: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'Poppins_400Regular',
    fontSize: 11,
    lineHeight: 18,
    color: C.success,
  },

  // MODALS

  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(40,28,20,0.45)',
  },

  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: C.ivory,
    padding: 24,
    borderRadius: 26,
    alignItems: 'center',

    shadowColor: C.brown,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8,
  },

  modalIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.cream,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  logoutModalIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  modalTitle: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 19,
    color: C.brown,
    textAlign: 'center',
    marginBottom: 8,
  },

  modalDescription: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 12,
    lineHeight: 20,
    color: C.muted,
    textAlign: 'center',
    marginBottom: 20,
  },

  primaryButton: {
    width: '100%',
    minHeight: 46,
    borderRadius: 24,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  primaryButtonText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 13,
    color: C.white,
    textAlign: 'center',
  },

  confirmSignOutButton: {
    width: '100%',
    minHeight: 46,
    borderRadius: 24,
    backgroundColor: C.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  confirmSignOutSpaced: {
    marginTop: 10,
  },

  continueEditingButton: {
    width: '100%',
    minHeight: 46,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.primary,
    backgroundColor: C.ivory,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  continueEditingText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 13,
    color: C.primary,
    textAlign: 'center',
  },

  removeButton: {
    width: '100%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },

  removeButtonText: {
    fontFamily: 'Poppins_500Medium',
    color: C.danger,
    fontSize: 12,
  },

  cancelButton: {
    width: '100%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.ivory,
    marginTop: 10,
  },

  cancelButtonText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 12,
    color: C.brown,
  },

  pressed: {
    opacity: 0.7,
  },

  signOutButtonWrap: {
    marginTop: 24,
  },

  disabled: {
    opacity: 0.5,
  },
});
