import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { MasonryPinCard } from '@/components/renter/rooms/MasonryPinCard/MasonryPinCard';
import type { RenterRoom } from '@/data/types';

type Props = {
  rooms: RenterRoom[];
  favoriteIds: string[];
  onToggleFavorite: (roomId: string) => void;
  onOpenRoom: (room: RenterRoom) => void;
};

/**
 * Balanced Pinterest aspect ratios (width / height) used before image metadata
 * resolves or when a listing has no uploaded photograph yet:
 *   0.75 (3:4 portrait), 1.22 (5:4 landscape), 0.82 (4:5 portrait),
 *   1.00 (1:1 square), 0.78 (portrait), 1.28 (4:3 landscape).
 */
const ASPECT_CYCLE = [0.75, 1.22, 0.82, 1.0, 1.28, 0.78] as const;

function aspectForRoom(room: RenterRoom, index: number): number {
  let hash = index;
  for (let i = 0; i < room.id.length; i += 1) {
    hash = (hash * 31 + room.id.charCodeAt(i)) % 997;
  }
  // Ensure neighboring items in column 0 and column 1 start with distinct ratios.
  const offset = index % 2 === 1 ? 1 : 0;
  return ASPECT_CYCLE[(hash + offset) % ASPECT_CYCLE.length];
}

/**
 * Genuine multi-column Pinterest masonry grid with independent vertical
 * column stacks, subtle initial right-column stagger, and variable card heights.
 */
export function MasonryGrid({
  rooms,
  favoriteIds,
  onToggleFavorite,
  onOpenRoom,
}: Props) {
  const { width } = useWindowDimensions();
  const columnCount = width >= 1060 ? 4 : width >= 720 ? 3 : 2;

  const columns: { room: RenterRoom; aspect: number }[][] = Array.from(
    { length: columnCount },
    () => [],
  );
  const heights = Array.from({ length: columnCount }, (_, idx) =>
    idx % 2 === 1 ? 0.16 : 0,
  );

  rooms.forEach((room, index) => {
    const aspect = aspectForRoom(room, index);
    let targetCol = 0;
    for (let c = 1; c < columnCount; c += 1) {
      if (heights[c] < heights[targetCol]) {
        targetCol = c;
      }
    }
    columns[targetCol].push({ room, aspect });
    // Estimated relative vertical height = 1 / aspectRatio + compact text footer
    heights[targetCol] += 1 / aspect + 0.28;
  });

  return (
    <View style={styles.row}>
      {columns.map((columnItems, colIndex) => (
        <View
          key={`masonry-col-${colIndex}`}
          style={[styles.column, colIndex % 2 === 1 && styles.staggeredColumn]}
        >
          {columnItems.map(({ room, aspect }) => (
            <MasonryPinCard
              key={room.id}
              room={room}
              defaultAspectRatio={aspect}
              isFavorite={favoriteIds.includes(room.id)}
              onToggleFavorite={() => onToggleFavorite(room.id)}
              onPress={() => onOpenRoom(room)}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  column: {
    flex: 1,
    gap: 11,
  },
  staggeredColumn: {
    paddingTop: 18,
  },
});
