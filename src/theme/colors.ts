import { Platform } from 'react-native';

// Elevated Android surfaces use one solid rounded drawable. Keep translucent
// overlays, badges and decorative shapes independent of these card tokens.
const android = Platform.OS === 'android';

/**
 * Official BoardPoint palette & glassmorphism tokens.
 *
 * Official brand colors:
 * - #BF7E46 — Caramel: primary branding, buttons, active elements, selected controls
 * - #FDECD8 — Warm cream: main backgrounds, sections, soft highlights
 * - #98C5E2 — Sky blue: maps, location controls, links, secondary actions
 * - #FFFDF9 — Ivory white: cards, modals, input areas, glass surfaces
 * - #4A3425 — Dark brown: main text, headings, primary icons
 */
export const colors = {
  // Official five-color core
  caramel: '#BF7E46',
  cream: '#FDECD8',
  skyBlue: '#98C5E2',
  ivory: '#FFFDF9',
  darkBrown: '#4A3425',

  // Semantic & UI surface tokens derived strictly from the official palette
  background: '#FFFDF9',
  surface: '#FFFDF9',
  card: android ? '#FFFDF9' : 'rgba(255, 253, 249, 0.78)',
  surfacePressed: 'rgba(253, 236, 216, 0.72)',
  peach: '#FDECD8',
  beige: 'rgba(253, 236, 216, 0.56)',
  primary: '#BF7E46',
  primaryPressed: '#A36735',
  onPrimary: '#FFFDF9',
  textPrimary: '#4A3425',
  textSecondary: '#7D6352',
  muted: '#7D6352',
  textDisabled: '#B7A395',
  border: 'rgba(74, 52, 37, 0.10)',
  borderStrong: 'rgba(74, 52, 37, 0.18)',
  switchTrackDisabled: '#DDD5CB',
  decorativeCircle: 'rgba(152, 197, 226, 0.24)',

  // Frosted glass tokens
  glass: android ? '#FFFDF9' : 'rgba(255, 253, 249, 0.68)',
  glassStrong: android ? '#FFFDF9' : 'rgba(255, 253, 249, 0.84)',
  glassCream: android ? '#FDECD8' : 'rgba(253, 236, 216, 0.45)',
  glassSky: 'rgba(152, 197, 226, 0.18)',
  glassBorder: 'rgba(255, 255, 255, 0.82)',
  glassBorderWarm: 'rgba(253, 236, 216, 0.90)',

  // Semantic status tokens derived from palette tones (no unrelated green/purple)
  error: '#A94438',
  errorBg: 'rgba(169, 68, 56, 0.10)',
  google: '#4285F4',
  infoBg: 'rgba(152, 197, 226, 0.22)',
  infoText: '#315E7B',
  badgeBg: '#FDECD8',
  badgeText: '#8E5629',
  selectedBg: 'rgba(253, 236, 216, 0.78)',
  selectedBorder: '#BF7E46',
  successBg: 'rgba(152, 197, 226, 0.24)',
  successText: '#2F5B78',
  successBorder: 'rgba(152, 197, 226, 0.46)',
  focusRing: 'rgba(191, 126, 70, 0.20)',
  warningBg: 'rgba(253, 236, 216, 0.85)',
  warningText: '#8E5629',
} as const;
