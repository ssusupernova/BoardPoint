import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { GlassIconButton, GlassSearchBar } from '@/components/glass';
import { MasonryGrid } from '@/components/renter/rooms/MasonryGrid/MasonryGrid';
import { PropertyMarkersMap } from '@/components/landlord/property/PropertyMarkersMap';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { ROOM_CATEGORY_ORDER, type RoomCategory } from '@/data/renter';
import { routes } from '@/routes';
import { toggleFavoriteRoom, useFavoriteRoomIds } from '@/services/favorites';
import { scoreListing } from '@/services/recommendations';
import { matchesListing, useRenterListingsState } from '@/services/renterListings';
import { colors } from '@/theme';
import { goBackOr } from '@/utils/navigation';
import { styles } from './RoomsScreen.styles';

function isCategory(value: unknown): value is RoomCategory {
  return typeof value === 'string' && (ROOM_CATEGORY_ORDER as string[]).includes(value);
}

type SortMode = 'match' | 'nearby' | 'price_asc';

export default function RoomsScreen() {
  const router = useRouter();
  const favoriteIds = useFavoriteRoomIds();

  const { category, q, sort } = useLocalSearchParams<{
    category?: string;
    q?: string;
    sort?: string;
  }>();

  const [selectedCategory, setSelectedCategory] = useState<RoomCategory | null>(() =>
    isCategory(category) ? category : null,
  );
  const [searchQuery, setSearchQuery] = useState(() => (typeof q === 'string' ? q : ''));
  const [showFilters, setShowFilters] = useState(() => sort === 'nearby');
  const [selectedPin, setSelectedPin] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>(() =>
    sort === 'nearby' ? 'nearby' : 'match',
  );

  const [prevParams, setPrevParams] = useState({ q, category, sort });
  if (prevParams.q !== q || prevParams.category !== category || prevParams.sort !== sort) {
    setPrevParams({ q, category, sort });
    if (prevParams.q !== q && typeof q === 'string') {
      setSearchQuery(q);
    }
    if (prevParams.category !== category || (prevParams.q !== q && q)) {
      setSelectedCategory(isCategory(category) ? category : null);
    }
    if (prevParams.sort !== sort && sort === 'nearby') {
      setSortMode('nearby');
      setShowFilters(true);
    }
  }

  const { listings, checklist, loading, error, reload } = useRenterListingsState();

  const filteredRooms = useMemo(() => {
    const base = listings
      .filter((room) => !selectedCategory || room.category === selectedCategory)
      .filter(room => matchesListing(room, searchQuery))
      .map((room) => (checklist ? scoreListing(room, checklist) : room));

    if (sortMode === 'nearby') {
      return [...base].sort((a, b) => a.distanceKm - b.distanceKm);
    }
    if (sortMode === 'price_asc') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    return [...base].sort((a, b) => b.matchPercent - a.matchPercent);
  }, [listings, selectedCategory, searchQuery, checklist, sortMode]);
  const pins = useMemo(() => Array.from(new Map(filteredRooms.flatMap(room =>
    room.latitude == null || room.longitude == null ? [] : [[room.propertyId, {
      id: room.propertyId, name: room.propertyName, address: room.area, latitude: room.latitude,
      longitude: room.longitude, confirmed: true,
    }] as const])).values()), [filteredRooms]);
  const selected = sort === 'nearby' ? pins.find(pin => pin.id === selectedPin) : undefined;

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
          {selectedCategory ?? 'Explore Rooms'}
        </Text>
        <GlassIconButton
          icon={showFilters ? 'close' : 'options-outline'}
          iconColor={showFilters ? colors.primary : colors.textPrimary}
          onPress={() => setShowFilters((open) => !open)}
          accessibilityLabel="Toggle search and filters"
          size={44}
        />
      </View>

      <View style={styles.searchWrap}>
        <GlassSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={reload}
          placeholder="Search property, room, or barangay"
          accessibilityLabel="Search property, room, or barangay"
        />
        {showFilters ? (
          <View style={styles.filterBar}>
            <View style={styles.sortRow}>
              {(
                [
                  { key: 'match', label: 'Best Match' },
                  { key: 'nearby', label: 'Nearby' },
                  { key: 'price_asc', label: 'Lowest Price' },
                ] as { key: SortMode; label: string }[]
              ).map((option) => {
                const active = sortMode === option.key;
                return (
                  <Pressable
                    key={option.key}
                    onPress={() => setSortMode(option.key)}
                    style={[styles.sortPill, active && styles.sortPillActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.sortPillText, active && styles.sortPillTextActive]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsContent}
      >
        <Pressable
          onPress={() => setSelectedCategory(null)}
          accessibilityRole="button"
          accessibilityState={{ selected: selectedCategory === null }}
          style={[styles.chip, selectedCategory === null && styles.chipActive]}
        >
          <Text style={[styles.chipText, selectedCategory === null && styles.chipTextActive]}>
            All Rooms
          </Text>
        </Pressable>
        {ROOM_CATEGORY_ORDER.map((item) => {
          const active = selectedCategory === item;
          return (
            <Pressable
              key={item}
              onPress={() => setSelectedCategory(active ? null : item)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.stateText}>Loading available rooms…</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>Couldn&apos;t load rooms</Text>
          <Text style={styles.stateText}>{error}</Text>
          <View style={styles.stateAction}>
            <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
          </View>
        </View>
      ) : filteredRooms.length === 0 ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>No rooms found</Text>
          <Text style={styles.stateText}>
            {searchQuery.trim()
              ? `No published rooms matched "${searchQuery.trim()}".`
              : 'Try clearing a filter or adjusting your search preferences.'}
          </Text>
          <View style={styles.stateAction}>
            {searchQuery.trim() || selectedCategory ? (
              <OutlineButton
                label="Clear search"
                icon="close-circle-outline"
                onPress={() => {
                  setSearchQuery('');
                  setSelectedCategory(null);
                }}
              />
            ) : (
              <OutlineButton
                label="Adjust preferences"
                icon="options-outline"
                onPress={() => router.push(routes.preferences)}
              />
            )}
          </View>
        </View>
      ) : (
        <View style={styles.masonryWrap}>
          {sort === 'nearby' && pins.length > 0 && <View style={{ gap: 10, marginBottom: 12 }}>
            <PropertyMarkersMap properties={pins} selectedId={selected?.id} onSelect={setSelectedPin} height={260} />
            {selected ? <OutlineButton label={`${selected.name} · Show all locations`} onPress={() => setSelectedPin(null)} />
              : <Text style={styles.stateText}>Select a pin to see its rooms.</Text>}
          </View>}
          <MasonryGrid
            rooms={selected ? filteredRooms.filter(room => room.propertyId === selected.id) : filteredRooms}
            favoriteIds={favoriteIds}
            onToggleFavorite={(roomId) => void toggleFavoriteRoom(roomId)}
            onOpenRoom={(room) => router.push(routes.renterRoom(room.id))}
          />
        </View>
      )}
    </ScreenContainer>
  );
}
