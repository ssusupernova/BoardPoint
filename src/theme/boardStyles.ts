import { Platform, StyleSheet, type TextStyle } from 'react-native';
import { fonts } from './typography';

const families: Record<string, string> = {
  '500': fonts.medium,
  '600': fonts.semibold,
  '700': fonts.bold,
  bold: fonts.bold,
  '800': fonts.extrabold,
  '900': fonts.extrabold,
};

// The older landlord and admin styles specify weights instead of Expo's
// per-face font names. Resolve once at style creation, never on each render.
function androidStyle(style: TextStyle) {
  if (!style || style.fontFamily || (style.fontSize == null && !style.fontWeight)) return style;
  const { fontWeight, ...rest } = style;
  return { ...rest, fontFamily: families[String(fontWeight)] ?? fonts.regular };
}

export const boardStyles = {
  create: ((styles: Record<string, TextStyle>) => {
    if (Platform.OS !== 'android') return StyleSheet.create(styles);
    return StyleSheet.create(Object.fromEntries(
      Object.entries(styles).map(([key, style]) => [key, androidStyle(style)]),
    ));
  }) as typeof StyleSheet.create,
};
