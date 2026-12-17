import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { colors, shadows } from '@/theme';
import { BackButton } from '@/components/common/BackButton/BackButton';

type Props = {
  icon: ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  iconSize?: number;
  iconColor?: string;
  disabled?: boolean;
  badgeCount?: number;
  style?: StyleProp<ViewStyle>;
};

const webBlurStyle = Platform.select<ViewStyle | undefined>({
  web: {
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
  } as unknown as ViewStyle,
  default: undefined,
});

/** Circular frosted glass icon button with >=44px accessible touch target. */
export function GlassIconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 44,
  iconSize = 20,
  iconColor = colors.textPrimary,
  disabled = false,
  badgeCount = 0,
  style,
}: Props) {
  if (icon === 'chevron-back' || icon === 'arrow-back') {
    return <BackButton onPress={onPress} disabled={disabled} accessibilityLabel={accessibilityLabel} />;
  }
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={
        badgeCount > 0 ? `${accessibilityLabel}, ${badgeCount} unread` : accessibilityLabel
      }
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          minWidth: 44,
          minHeight: 44,
        },
        webBlurStyle,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={26}
          tint="light"
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <Ionicons name={icon} size={iconSize} color={iconColor} />
      {badgeCount > 0 ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    overflow: 'hidden',
    ...shadows.subtle,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
  disabled: {
    opacity: 0.45,
  },
  dot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.ivory,
  },
});
