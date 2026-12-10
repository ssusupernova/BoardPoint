import { useMemo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RecommendationSection } from '@/components/renter/rooms/RecommendationSection/RecommendationSection';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { toggleFavoriteRoom, useFavoriteRoomIds } from '@/services/favorites';
import { personalizedRecommendations } from '@/services/personalizedRecommendations';
import { useRoomInteractions } from '@/services/roomInteractions';
import { useRenterListingsState } from '@/services/renterListings';
import { scoreListing } from '@/services/recommendations';
import { colors } from '@/theme';
import { styles } from './FindRoomDashboard.styles';

type Props = {
  userId: string;
};

export function FindRoomDashboard({ userId }: Props) {
  const router = useRouter();
  const favoriteIds = useFavoriteRoomIds();
  const { interactions } = useRoomInteractions();
  const { listings, checklist, loading, error, reload } = useRenterListingsState();

  const topPicks = useMemo(() => {
    if (!checklist) return { rooms: [], hasHistory: false };
    return personalizedRecommendations(listings, checklist, interactions, favoriteIds);
  }, [listings, checklist, interactions, favoriteIds]);

  const nearby = useMemo(() => {
    if (!checklist) return [];
    return listings
      .filter((room) => room.distanceKnown !== false)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6)
      .map((room) => scoreListing(room, checklist));
  }, [listings, checklist]);

  const picks = topPicks.rooms.slice(0, 6);

  if (loading) {
    return (
      <View style={styles.section}>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Finding rooms for you...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.section}>
        <View style={styles.loading}>
          <Text style={styles.loadingText}>{error}</Text>
          <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
        </View>
      </View>
    );
  }

  return (
    <>
      <View style={styles.section}>
        <RecommendationSection
          title="Top Picks"
          subtitle={topPicks.hasHistory ? 'Based on rooms you explored and your preferences.' : 'Based on your preferences. Refine them anytime.'}
          rooms={picks}
          favoriteIds={favoriteIds}
          onToggleFavorite={(roomId) => void toggleFavoriteRoom(roomId)}
          onOpenRoom={(room) => router.push(routes.renterRoom(room.id))}
          onSeeAll={() => router.push(routes.renterRecommended)}
        />
        {picks.length === 0 ? (
          <Text style={styles.emptyInline}>No matches yet. Adjust your preferences to see recommendations.</Text>
        ) : null}
        <View style={styles.browseAllWrap}>
          <OutlineButton label="Browse All Rooms" icon="search-outline" onPress={() => router.push(routes.renterRooms)} />
        </View>
      </View>

      {nearby.length > 0 ? (
        <View style={styles.section}>
          <RecommendationSection
            title="Nearby"
            subtitle="Closest available rooms to your saved area."
            rooms={nearby}
            favoriteIds={favoriteIds}
            onToggleFavorite={(roomId) => void toggleFavoriteRoom(roomId)}
            onOpenRoom={(room) => router.push(routes.renterRoom(room.id))}
            onSeeAll={() => router.push(routes.renterRoomsNearby)}
          />
        </View>
      ) : null}
    </>
  );
}
