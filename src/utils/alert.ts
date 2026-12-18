import { Alert as NativeAlert, Platform } from 'react-native';

/** React Native Web's Alert does not dispatch native confirmation callbacks. */
export const Alert: Pick<typeof NativeAlert, 'alert'> = {
  alert(title, message, buttons, options) {
    if (Platform.OS !== 'web') return NativeAlert.alert(title, message, buttons, options);
    const text = [title, message].filter(Boolean).join('\n\n');
    if (!buttons || buttons.length <= 1) {
      window.alert(text);
      buttons?.[0]?.onPress?.();
      return;
    }
    const choices = buttons.filter(button => button.style !== 'cancel');
    const selected = choices.find(button => window.confirm(`${text}\n\n${button.text}?`));
    (selected ?? buttons.find(button => button.style === 'cancel'))?.onPress?.();
  },
};
