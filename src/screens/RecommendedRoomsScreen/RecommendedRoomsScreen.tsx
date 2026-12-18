import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { GlassIconButton } from '@/components/glass';
import { MasonryGrid } from '@/components/renter/rooms/MasonryGrid/MasonryGrid';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { ROOM_CATEGORY_ORDER, type RoomCategory } from '@/data/renter';
import { routes } from '@/routes';
import { toggleFavoriteRoom, useFavoriteRoomIds } from '@/services/favorites';
import { averageMatch, recommendRooms } from '@/services/recommendations';
import { useRenterListingsState } from '@/services/renterListings';
import { colors } from '@/theme';
import { goBackOr } from '@/utils/navigation';
import { styles } from './RecommendedRoomsScreen.styles';

/**
 * Recommended Rooms: personalized preference matches displayed in a true
 * Pinterest-style staggered masonry layout with category filter chips.
 */
export default function RecommendedRoomsScreen() {
  const router = useRouter();
  const favoriteIds = useFavoriteRoomIds();
  const [selectedCategory, setSelectedCategory] = useState<RoomCategory | null>(null);
  const { listings, checklist, loading, error, reload } = useRenterListingsState();

  const ranked = useMemo(
    () => (checklist ? recommendRooms(listings, checklist) : []),
    [listings, checklist],
  );

  const visibleRooms = useMemo(
    () =>
      selectedCategory
        ? ranked.filter((room) => room.category === selectedCategory)
        : ranked,
    [ranked, selectedCategory],
  );

  return (
    <ScreenContainer maxWidth={1160}>
      <View style={styles.headerRow}>
        <GlassIconButton
          icon="chevron-back"
          onPress={() => goBackOr(routes.renterDashboard)}
          accessibilityLabel="Go back"
          size={44}
        />
        <Text style={styles.headerTitle} numberOfLines={1}>
          Top Picks
        </Text>
        <GlassIconButton
          icon="options-outline"
          onPress={() => router.push(routes.preferences)}
          accessibilityLabel="Adjust preferences"
          size={44}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsContent}
      >
        <Pressable
          onPress={() => setSelectedCategory(null)}
          style={[styles.chip, selectedCategory === null && styles.chipActive]}
          accessibilityRole="button"
          accessibilityState={{ selected: selectedCategory === null }}
        >
          <Text style={[styles.chipText, selectedCategory === null && styles.chipTextActive]}>
            All Matches
          </Text>
        </Pressable>
        {ROOM_CATEGORY_ORDER.map((category) => {
          const active = selectedCategory === category;
          return (
            <Pressable
              key={category}
              onPress={() => setSelectedCategory(active ? null : category)}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{category}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Finding your best matches…</Text>
        </View>
      ) : error ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Couldn&apos;t load matches</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <View style={styles.emptyAction}>
            <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
          </View>
        </View>
      ) : visibleRooms.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No matches yet</Text>
          <Text style={styles.emptyText}>
            Widen your budget, radius, or must-haves to surface matching rooms.
          </Text>
          <View style={styles.emptyAction}>
            <OutlineButton
              label="Adjust preferences"
              icon="options-outline"
              onPress={() => router.push(routes.preferences)}
            />
          </View>
        </View>
      ) : (
        <>
          <Text style={styles.summary}>
            {visibleRooms.length} {visibleRooms.length === 1 ? 'match' : 'matches'} •{' '}
            {averageMatch(visibleRooms)}% average match
          </Text>
          <View style={styles.masonryWrap}>
            <MasonryGrid
              rooms={visibleRooms}
              favoriteIds={favoriteIds}
              onToggleFavorite={(roomId) => void toggleFavoriteRoom(roomId)}
              onOpenRoom={(room) => router.push(routes.renterRoom(room.id))}
            />
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
