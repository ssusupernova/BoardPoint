import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import type { RenterRoom } from '@/data/types';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { styles } from './MasonryPinCard.styles';

type Props = {
  room: RenterRoom;
  defaultAspectRatio: number;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onPress: () => void;
};

/**
 * Compact Pinterest-style accommodation pin card: dominant photograph with
 * floating top-right favorite button and minimal title/location/price below.
 */
export function MasonryPinCard({
  room,
  defaultAspectRatio,
  isFavorite,
  onToggleFavorite,
  onPress,
}: Props) {
  const [naturalAspect, setNaturalAspect] = useState<number | null>(null);
  const aspectRatio = naturalAspect ?? defaultAspectRatio;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${room.title}, ${room.barangayLabel ?? room.area}, ${formatPeso(room.price)} per month`}
        style={({ pressed }) => [styles.cardSurface, pressed && styles.cardPressed]}
      >
        <View style={[styles.mediaWrap, { aspectRatio }]}>
          {room.imageUri ? (
            <Image
              source={{ uri: room.imageUri }}
              style={styles.image}
              contentFit="cover"
              transition={180}
              onLoad={(event) => {
                const w = event.source?.width;
                const h = event.source?.height;
                if (w && h && h > 0) {
                  // Clamp natural image ratio so pins remain staggered without extremes.
                  const clamped = Math.max(0.72, Math.min(1.28, w / h));
                  setNaturalAspect(clamped);
                }
              }}
            />
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="bed-outline" size={32} color={colors.primary} />
            </View>
          )}
        </View>

        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={1}>
            {room.title}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.location} numberOfLines={1}>
              {room.barangayLabel ?? room.area}
            </Text>
            <Text style={styles.price}>{formatPeso(room.price)}/mo</Text>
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
        <Ionicons
          name={isFavorite ? 'heart' : 'heart-outline'}
          size={16}
          color={isFavorite ? colors.primary : colors.textPrimary}
        />
      </Pressable>
    </View>
  );
}
