import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { RenterRoom } from '@/data/types';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { styles } from './FeaturedRoomCard.styles';

type Props = {
  room: RenterRoom;
  width: number;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onPress: () => void;
  showDistanceBadge?: boolean;
};

/**
 * Large photo-focused dashboard card with localized lower gradient overlay,
 * frosted caramel-heart favorite button, and floating translucent "View Room" pill.
 */
export function FeaturedRoomCard({
  room,
  width,
  isFavorite,
  onToggleFavorite,
  onPress,
  showDistanceBadge = false,
}: Props) {
  return (
    <View style={[styles.card, { width }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`View ${room.title}, ${formatPeso(room.price)} per month`}
        style={({ pressed }) => [styles.cardSurface, pressed && styles.cardPressed]}
      >
        {room.imageUri ? (
          <Image
            source={{ uri: room.imageUri }}
            style={styles.image}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="bed-outline" size={40} color={colors.primary} />
          </View>
        )}

        {showDistanceBadge && room.distanceKnown !== false ? (
          <View style={styles.distanceTag}>
            {Platform.OS === 'ios' ? (
              <BlurView
                intensity={22}
                tint="dark"
                experimentalBlurMethod="dimezisBlurView"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <Ionicons name="navigate-outline" size={12} color={colors.ivory} />
            <Text style={styles.distanceTagText}>{room.distanceKm.toFixed(1)} km</Text>
          </View>
        ) : null}

        <LinearGradient
          colors={['rgba(42, 28, 19, 0)', 'rgba(42, 28, 19, 0.50)', 'rgba(42, 28, 19, 0.80)']}
          locations={[0, 0.48, 1]}
          style={styles.bottomGradient}
          pointerEvents="none"
        />

        <View style={styles.overlayContent} pointerEvents="none">
          <View style={styles.metaRow}>
            <View style={styles.metaLeft}>
              <Text style={styles.title} numberOfLines={1}>
                {room.title}
              </Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={13} color="rgba(255, 253, 249, 0.90)" />
                <Text style={styles.location} numberOfLines={1}>
                  {room.barangayLabel ?? room.area}
                </Text>
              </View>
            </View>

            <View style={styles.pricePill}>
              <Text style={styles.priceText}>{formatPeso(room.price)}/mo</Text>
            </View>
          </View>

          <View style={styles.actionStrip}>
            {Platform.OS === 'ios' ? (
              <BlurView
                intensity={26}
                tint="light"
                experimentalBlurMethod="dimezisBlurView"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <Text style={styles.actionStripText}>View Room</Text>
          </View>
        </View>
      </Pressable>

      <Pressable
        onPress={onToggleFavorite}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ selected: isFavorite }}
        accessibilityLabel={
          isFavorite ? `Remove ${room.title} from saved rooms` : `Save ${room.title}`
        }
        style={({ pressed }) => [styles.favoriteButton, pressed && styles.favoritePressed]}
      >
        {Platform.OS === 'ios' ? (
          <BlurView
            intensity={24}
            tint="light"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <Ionicons
          name={isFavorite ? 'heart' : 'heart-outline'}
          size={18}
          color={colors.primary}
        />
      </Pressable>
    </View>
  );
}
