import { useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { GlassCard } from '@/components/glass';
import { FeaturedRoomCard } from '@/components/renter/rooms/FeaturedRoomCard/FeaturedRoomCard';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { toggleFavoriteRoom, useFavoriteRoomIds } from '@/services/favorites';
import { personalizedRecommendations } from '@/services/personalizedRecommendations';
import { useRoomInteractions } from '@/services/roomInteractions';
import { useRenterListingsState } from '@/services/renterListings';
import { colors } from '@/theme';
import { styles } from './FindRoomDashboard.styles';

type Props = {
  /** Signed-in renter's account id. */
  userId: string;
};

/**
 * Photo-focused discovery sections on the Renter Home page:
 * 1) Top Picks for You (when preferences are saved) or Discover Rooms (eligible
 *    published listings when preferences aren't set yet)
 * 2) Nearby Rooms (strictly proximity-ranked when a search origin exists)
 */
export function FindRoomDashboard({ userId: _userId }: Props) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const favoriteIds = useFavoriteRoomIds();
  const { interactions } = useRoomInteractions();
  const { listings, checklist, hasSavedPreferences, loading, error, reload } =
    useRenterListingsState();

  const cardWidth = Math.min(Math.max(width - 56, 270), 356);

  const primaryRooms = useMemo(() => {
    if (!hasSavedPreferences) {
      return listings.slice(0, 8);
    }
    if (!checklist) return [];
    return personalizedRecommendations(listings, checklist, interactions, favoriteIds, 8).rooms;
  }, [hasSavedPreferences, listings, checklist, interactions, favoriteIds]);

  const hasOriginPoint = Boolean(checklist?.originPoint);
  const nearbyRooms = useMemo(() => {
    const withCoords = listings.filter((item) => item.distanceKnown !== false);
    if (withCoords.length === 0) return [];
    return [...withCoords]
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 8);
  }, [listings]);

  if (loading) {
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {hasSavedPreferences ? 'Top Picks for You' : 'Discover Rooms'}
          </Text>
        </View>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading rooms in Dapitan City…</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Discover Rooms</Text>
        </View>
        <View style={styles.loading}>
          <Text style={styles.loadingText}>{error}</Text>
          <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
        </View>
      </View>
    );
  }

  return (
    <>
      {!hasSavedPreferences ? (
        <GlassCard blur tone="ivory" style={styles.reminderCard}>
          <View style={styles.reminderLeft}>
            <View style={styles.reminderIconWrap}>
              <Ionicons name="options-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.reminderCopy}>
              <Text style={styles.reminderTitle} numberOfLines={1}>
                Personalize your matches
              </Text>
              <Text style={styles.reminderSub} numberOfLines={1}>
                Set your Dapitan City area, budget, and must-haves.
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push(routes.preferences)}
            accessibilityRole="button"
            accessibilityLabel="Set up your room preferences"
            style={styles.reminderCta}
          >
            <Text style={styles.reminderCtaText}>Set up</Text>
          </Pressable>
        </GlassCard>
      ) : null}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {hasSavedPreferences ? 'Top Picks for You' : 'Discover Rooms'}
          </Text>
          <Pressable
            onPress={() =>
              router.push(hasSavedPreferences ? routes.renterRecommended : routes.renterRooms)
            }
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              hasSavedPreferences ? 'See all top picks' : 'See all rooms'
            }
            style={styles.seeAllButton}
          >
            <Text style={styles.seeAllText}>See All</Text>
          </Pressable>
        </View>

        {primaryRooms.length > 0 ? (
          <FlatList
            data={primaryRooms}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselContent}
            renderItem={({ item }) => (
              <FeaturedRoomCard
                room={item}
                width={cardWidth}
                isFavorite={favoriteIds.includes(item.id)}
                onToggleFavorite={() => void toggleFavoriteRoom(item.id)}
                onPress={() => router.push(routes.renterRoom(item.id))}
              />
            )}
          />
        ) : (
          <Text style={styles.loadingText}>
            No published rooms available right now.
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby Rooms</Text>
          <Pressable
            onPress={() =>
              router.push(hasOriginPoint ? routes.renterRoomsNearby : routes.preferences)
            }
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              hasOriginPoint ? 'See all nearby rooms' : 'Configure search location'
            }
            style={styles.seeAllButton}
          >
            <Text style={styles.seeAllText}>
              {hasOriginPoint ? 'See All' : 'Set origin'}
            </Text>
          </Pressable>
        </View>

        {hasOriginPoint && nearbyRooms.length > 0 ? (
          <FlatList
            data={nearbyRooms}
            keyExtractor={(item) => `nearby-${item.id}`}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselContent}
            renderItem={({ item }) => (
              <FeaturedRoomCard
                room={item}
                width={cardWidth}
                isFavorite={favoriteIds.includes(item.id)}
                onToggleFavorite={() => void toggleFavoriteRoom(item.id)}
                onPress={() => router.push(routes.renterRoom(item.id))}
                showDistanceBadge
              />
            )}
          />
        ) : (
          <GlassCard blur tone="ivory" style={styles.reminderCard}>
            <View style={styles.reminderLeft}>
              <View style={styles.reminderIconWrap}>
                <Ionicons name="location-outline" size={18} color={colors.primary} />
              </View>
              <View style={styles.reminderCopy}>
                <Text style={styles.reminderTitle} numberOfLines={1}>
                  {hasOriginPoint
                    ? 'No pinned distances nearby yet'
                    : 'Set your Dapitan City search origin'}
                </Text>
                <Text style={styles.reminderSub} numberOfLines={1}>
                  {hasOriginPoint
                    ? 'Explore all available listings or widen your radius.'
                    : 'Choose an area to rank rooms by distance.'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => router.push(routes.preferences)}
              accessibilityRole="button"
              accessibilityLabel="Configure search location"
              style={styles.reminderCta}
            >
              <Text style={styles.reminderCtaText}>Choose</Text>
            </Pressable>
          </GlassCard>
        )}
      </View>
    </>
  );
}
