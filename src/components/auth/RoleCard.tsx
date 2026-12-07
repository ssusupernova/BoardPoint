import { Pressable, StyleSheet, Text, View } from 'react-native';
import Octicons from '@expo/vector-icons/Octicons';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts, radii, shadows, spacing } from '@/theme';

export type UserRole = 'renter' | 'landlord';

interface RoleCardProps {
  role: UserRole;
  title: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}

export function RoleCard({
  role,
  title,
  selected,
  onPress,
  accessibilityLabel,
}: RoleCardProps) {
  const isRenter = role === 'renter';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? `${title} role option`}
      style={({ pressed }) => [
        styles.card,
        selected ? styles.cardSelected : styles.cardUnselected,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.iconContainer}>
          {isRenter ? (
            <Octicons
              name="briefcase"
              size={22}
              color={selected ? colors.primary : colors.textPrimary}
            />
          ) : (
            <Ionicons
              name="home-outline"
              size={23}
              color={selected ? colors.primary : colors.textPrimary}
            />
          )}
        </View>

        <View
          style={[
            styles.radioCircle,
            selected ? styles.radioSelected : styles.radioUnselected,
          ]}
        />
      </View>

      <Text style={[styles.title, selected && styles.titleSelected]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 112,
    borderRadius: radii.xl,
    padding: spacing.md + 2,
    justifyContent: 'space-between',
    backgroundColor: colors.glassStrong,
    ...shadows.subtle,
  },
  cardSelected: {
    backgroundColor: colors.glassCream,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  cardUnselected: {
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconContainer: {
    width: 28,
    height: 28,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  radioSelected: {
    backgroundColor: colors.primary,
  },
  radioUnselected: {
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: 'transparent',
  },
  title: {
    marginTop: 18,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textPrimary,
    letterSpacing: 0.5,
  },
  titleSelected: {
    color: colors.textPrimary,
  },
});
