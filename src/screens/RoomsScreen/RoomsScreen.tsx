
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { RoomListingCard } from '@/components/renter/rooms/RoomListingCard/RoomListingCard';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';

import {
  ROOM_CATEGORY_ORDER,
  type RoomCategory,
} from '@/data/renter';

import { routes } from '@/routes';

import {
  toggleFavoriteRoom,
  useFavoriteRoomIds,
} from '@/services/favorites';

import { scoreListing } from '@/services/recommendations';
import { useRenterListingsState } from '@/services/renterListings';
import { colors } from '@/theme';
import { goBackOr } from '@/utils/navigation';
import { styles } from './RoomsScreen.styles';

function isCategory(value: unknown): value is RoomCategory {
  return (
    typeof value === 'string' &&
    (ROOM_CATEGORY_ORDER as string[]).includes(value)
  );
}

export default function RoomsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const favoriteIds = useFavoriteRoomIds();

  const { category } = useLocalSearchParams<{
    category?: string;
  }>();

  const activeCategory = isCategory(category)
    ? category
    : null;

  const {
    listings,
    checklist,
    loading,
    error,
    reload,
  } = useRenterListingsState();

  const rooms = checklist
    ? listings
        .filter(
          (room) =>
            !activeCategory ||
            room.category === activeCategory
        )
        .map((room) => scoreListing(room, checklist))
        .sort(
          (a, b) => b.matchPercent - a.matchPercent
        )
    : [];

  const categories = activeCategory
    ? [activeCategory]
    : ROOM_CATEGORY_ORDER;

  const sections = categories
    .map((item) => ({
      category: item,
      rooms: rooms.filter(
        (room) => room.category === item
      ),
    }))
    .filter((section) => section.rooms.length > 0);

  const cardWidth = Math.min(width * 0.78, 340);

  return (
    <ScreenContainer>
      <PageHeader
        title={activeCategory ?? 'Explore rooms'}
        subtitle="Matches closest to your checklist"
        onBack={() => goBackOr(routes.renterDashboard)}
      />

      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.primary} />

          <Text style={styles.stateText}>
            Loading available rooms…
          </Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>
            Couldn&apos;t load rooms
          </Text>

          <Text style={styles.stateText}>
            {error}
          </Text>

          <View style={styles.stateAction}>
            <OutlineButton
              label="Try again"
              icon="refresh-outline"
              onPress={reload}
            />
          </View>
        </View>
      ) : rooms.length === 0 ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>
            No rooms available yet
          </Text>

          <Text style={styles.stateText}>
            {activeCategory
              ? `There are no available ${activeCategory.toLowerCase()} rooms right now.`
              : 'Landlords have not published any available rooms yet. Check back soon.'}
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.summary}>
            {rooms.length}{' '}
            {rooms.length === 1 ? 'room' : 'rooms'}{' '}
            available
          </Text>

          <View style={styles.sections}>
            {sections.map((section) => (
              <View
                key={section.category}
                style={styles.section}
              >
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>
                    {section.category}
                  </Text>

                  <Text style={styles.sectionCount}>
                    {section.rooms.length}{' '}
                    {section.rooms.length === 1
                      ? 'room'
                      : 'rooms'}
                  </Text>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={
                    styles.horizontalList
                  }
                  snapToInterval={cardWidth + 12}
                  decelerationRate="fast"
                  nestedScrollEnabled
                >
                  {section.rooms.map((room) => (
                    <View
                      key={room.id}
                      style={{ width: cardWidth }}
                    >
                      <RoomListingCard
                        room={room}
                        isFavorite={favoriteIds.includes(
                          room.id
                        )}
                        onToggleFavorite={() =>
                          void toggleFavoriteRoom(room.id)
                        }
                        onViewRoom={() =>
                          router.push(
                            routes.renterRoom(room.id)
                          )
                        }
                      />
                    </View>
                  ))}
                </ScrollView>
              </View>
            ))}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
