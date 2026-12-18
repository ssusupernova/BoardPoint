import { Platform, Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { colors, fonts, radii, shadows } from '@/theme';
import { webFieldBorderColor, webInputReset } from '@/styles/webInput';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmitEditing?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const webBlurStyle = Platform.select<ViewStyle | undefined>({
  web: {
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
  } as unknown as ViewStyle,
  default: undefined,
});

/** Rounded frosted glass search bar (48px pill) with vertically aligned search & clear controls. */
export function GlassSearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
  onSubmitEditing,
  onFocus,
  onBlur,
  accessibilityLabel,
  style,
}: Props) {
  return (
    <View style={[styles.container, webBlurStyle, style]}>
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={24}
          tint="light"
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {onSubmitEditing ? (
        <Pressable
          onPress={onSubmitEditing}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Search"
          style={styles.icon}
        >
          <Ionicons name="search-outline" size={20} color={colors.textSecondary} />
        </Pressable>
      ) : (
        <Ionicons name="search-outline" size={20} color={colors.textSecondary} style={styles.icon} />
      )}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.primary}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.input}
        accessibilityLabel={accessibilityLabel ?? placeholder}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={({ pressed }) => [styles.clearButton, pressed && styles.clearPressed]}
        >
          <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 48,
    borderRadius: radii.full,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: webFieldBorderColor(colors.glassBorder),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    overflow: 'hidden',
    ...shadows.subtle,
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.regular,
    fontSize: 14.5,
    color: colors.textPrimary,
    paddingVertical: 0,
    ...webInputReset,
  },
  clearButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -6,
  },
  clearPressed: {
    opacity: 0.65,
  },
});
