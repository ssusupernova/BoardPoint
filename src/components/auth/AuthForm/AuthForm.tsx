import { createElement, type FormEvent, type ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';

type Props = {
  children: ReactNode;
  onSubmit: () => void;
  style?: StyleProp<ViewStyle>;
};

const webFormStyle = {
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
} as const;

const hiddenSubmitStyle = {
  position: 'absolute',
  width: 1,
  height: 1,
  opacity: 0,
  pointerEvents: 'none',
} as const;

export function AuthForm({ children, onSubmit, style }: Props) {
  if (Platform.OS === 'web') {
    return createElement(
      'form',
      {
        onSubmit: (event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          onSubmit();
        },
        style: webFormStyle,
      },
      children,
      createElement('button', {
        type: 'submit',
        tabIndex: -1,
        'aria-hidden': true,
        style: hiddenSubmitStyle,
      }),
    );
  }

  return <View style={style}>{children}</View>;
}
