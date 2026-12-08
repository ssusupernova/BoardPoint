import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { GeoPoint } from '@/services/geocode';
import { colors, fonts, radii, shadows } from '@/theme';
import { MAP_TILE_SIZE, tilesInViewport } from '@/utils/webMercator';

type Props = {
  point: GeoPoint;
  title: string;
};

const ZOOM = 15;

/** Web OpenStreetMap tile preview with pinned property marker. */
export function PropertyLocationPreview({ point, title }: Props) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const tiles = size ? tilesInViewport(point, ZOOM, size) : [];

  return (
    <View
      style={styles.container}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}
      accessibilityLabel={`Map showing ${title}`}
    >
      {tiles.map((tile) => (
        <Image
          key={`${tile.x}-${tile.y}`}
          source={{ uri: `https://tile.openstreetmap.org/${ZOOM}/${tile.x}/${tile.y}.png` }}
          style={[styles.tile, { left: tile.left, top: tile.top }]}
          resizeMode="cover"
        />
      ))}

      <View style={styles.markerWrap} pointerEvents="none">
        <View style={styles.markerOffset}>
          <Ionicons name="location" size={34} color={colors.primary} />
        </View>
      </View>

      <Text style={styles.attribution}>© OpenStreetMap contributors</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 196,
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.cream,
    position: 'relative',
    ...shadows.subtle,
  },
  tile: {
    position: 'absolute',
    width: MAP_TILE_SIZE,
    height: MAP_TILE_SIZE,
  },
  markerWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerOffset: {
    transform: [{ translateY: -15 }],
  },
  attribution: {
    position: 'absolute',
    left: 10,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255, 253, 249, 0.86)',
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.textPrimary,
  },
});
