import { Platform, type TextStyle } from 'react-native';

/** Brand caramel used for the focused field border (#BF7E46). */
export const WEB_FOCUS_BORDER_COLOR = '#BF7E46';

/**
 * Web-only reset for the browser's default focus outline. React Native Web
 * renders `TextInput` as a real <input>/<textarea>, so the user-agent outline
 * paints a hard rectangular ring inside our rounded field wrappers.
 */
export const webInputReset: TextStyle =
  Platform.OS === 'web'
    ? ({
        outlineStyle: 'solid',
        outlineWidth: 0,
        outlineColor: 'transparent',
        WebkitTapHighlightColor: 'transparent',
      } as unknown as TextStyle)
    : {};

/**
 * Exposes the field border color through a CSS variable on web. The global
 * focus rules swap the variable to caramel, while validation error styles keep
 * their literal red border and therefore still win.
 */
export function webFieldBorderColor(fallback: string): string {
  return Platform.OS === 'web' ? `var(--bp-field-border, ${fallback})` : fallback;
}
