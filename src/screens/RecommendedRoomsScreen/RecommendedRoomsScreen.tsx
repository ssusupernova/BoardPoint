import { useMemo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { RecommendationSection } from '@/components/renter/rooms/RecommendationSection/RecommendationSection';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { toggleFavoriteRoom, useFavoriteRoomIds } from '@/services/favorites';
import { averageMatch, groupByCategory, recommendRooms, scoreListing } from '@/services/recommendations';
import { useRenterListingsState } from '@/services/renterListings';
import { colors } from '@/theme';
import { styles } from './RecommendedRoomsScreen.styles';
import { goBackOr } from '@/utils/navigation';

/**
 * Recommended Rooms: the marketplace ranked against the renter's saved
 * preferences, split into category carousels. Falls back to sensible defaults
 * (and nudges the renter to set preferences) when nothing is saved yet.
 */
export default function RecommendedRoomsScreen() {
  const router = useRouter();
  const favoriteIds = useFavoriteRoomIds();
  const { listings, checklist, hasSavedPreferences, loading, error, reload } =
    useRenterListingsState();

  const ranked = useMemo(
    () => (checklist ? recommendRooms(listings, checklist) : []),
    [listings, checklist],
  );
  const groups = useMemo(() => groupByCategory(ranked), [ranked]);
  const nearby = useMemo(() => {
    if (!checklist) return [];
    return listings
      .filter((room) => room.distanceKnown !== false)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6)
      .map((room) => scoreListing(room, checklist));
  }, [listings, checklist]);

  const openRoom = (roomId: string) => router.push(routes.renterRoom(roomId));

  return (
    <ScreenContainer>
      <PageHeader
        title="Recommended rooms"
        subtitle="Ranked against your search preferences"
        onBack={() => goBackOr(routes.renterDashboard)}
      />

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
      ) : ranked.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No matches yet</Text>
          <Text style={styles.emptyText}>
            Widen your budget, radius or must-haves and we&apos;ll surface rooms that fit.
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
            {ranked.length} matches · {averageMatch(ranked)}% average match
          </Text>

          {!hasSavedPreferences ? (
            <View style={styles.banner}>
              <View style={styles.bannerIcon}>
                <Ionicons name="sparkles-outline" size={19} color={colors.primary} />
              </View>
              <View style={styles.bannerCopy}>
                <Text style={styles.bannerTitle}>Personalize these results</Text>
                <Text style={styles.bannerText}>
                  Set your budget, area and must-haves for sharper matches.
                </Text>
              </View>
            </View>
          ) : null}

          {groups.map((group) => (
            <RecommendationSection
              key={group.category}
              title={group.category}
              subtitle={`${group.rooms.length} ${
                group.rooms.length === 1 ? 'room' : 'rooms'
              } match`}
              rooms={group.rooms}
              favoriteIds={favoriteIds}
              onToggleFavorite={(roomId) => void toggleFavoriteRoom(roomId)}
              onOpenRoom={(room) => openRoom(room.id)}
              onSeeAll={() => router.push(routes.renterRoomsByCategory(group.category))}
            />
          ))}

          {nearby.length > 0 ? (
            <RecommendationSection
              title="Nearby available rooms"
              subtitle="Closest to your saved area — based on distance, not viewing history."
              rooms={nearby}
              favoriteIds={favoriteIds}
              onToggleFavorite={(roomId) => void toggleFavoriteRoom(roomId)}
              onOpenRoom={(room) => openRoom(room.id)}
              onSeeAll={() => router.push(routes.renterRooms)}
            />
          ) : null}

          <View style={styles.emptyAction}>
            <OutlineButton
              label="Adjust preferences"
              icon="options-outline"
              onPress={() => router.push(routes.preferences)}
            />
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
