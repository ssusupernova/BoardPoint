import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { GlassIconButton } from '@/components/glass';
import { RenterScreen } from '@/components/navigation/RenterScreen/RenterScreen';
import { FilterTabs } from '@/components/renter/FilterTabs/FilterTabs';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { PrimaryButton } from '@/components/ui/PrimaryButton/PrimaryButton';
import type { RenterRoom } from '@/data/types';
import { routes } from '@/routes';
import { toggleFavoriteRoom, useFavoriteRoomIds } from '@/services/favorites';
import { useRenterListingsState } from '@/services/renterListings';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { styles } from './SavedScreen.styles';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'rooms', label: 'Rooms' },
  { key: 'properties', label: 'Properties' },
];

function SavedRoomCard({
  room,
  onOpen,
  onRemove,
}: {
  room: RenterRoom;
  onOpen: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.media}>
        {room.imageUri ? (
          <Image
            source={{ uri: room.imageUri }}
            style={styles.image}
            contentFit="cover"
            transition={180}
          />
        ) : (
          <View style={styles.placeholder} accessibilityLabel="Room photo placeholder">
            <Ionicons name="bed-outline" size={40} color={colors.primary} />
          </View>
        )}

        <Pressable style={StyleSheet.absoluteFill} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open ${room.title}`} />
        <Pressable
          onPress={onRemove}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityState={{ selected: true }}
          accessibilityLabel={`Remove ${room.title} from saved rooms`}
          style={({ pressed }) => [styles.favorite, pressed && styles.favoritePressed]}
        >
          <Ionicons name="heart" size={18} color={colors.primary} />
        </Pressable>

        <View style={styles.overlay}>
          <View style={styles.overlayCopy}>
            <Text style={styles.overlayTitle} numberOfLines={1}>
              {room.title}
            </Text>
            <View style={styles.overlayLocation}>
              <Ionicons name="location-outline" size={13} color="rgba(255, 253, 249, 0.86)" />
              <Text style={styles.overlayArea} numberOfLines={1}>
                {room.barangayLabel ?? room.area}
              </Text>
            </View>
            <View style={styles.overlayPriceRow}>
              <Text style={styles.overlayPrice}>{formatPeso(room.price)}</Text>
              <Text style={styles.overlayPerMonth}>/month</Text>
            </View>
          </View>

          <Pressable
            onPress={onOpen}
            accessibilityRole="button"
            accessibilityLabel={`View room ${room.title}`}
            style={({ pressed }) => [styles.viewPill, pressed && styles.viewPillPressed]}
          >
            <Text style={styles.viewPillText}>View Room</Text>
            <Ionicons name="arrow-forward" size={14} color={colors.primary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default function SavedScreen() {
  const router = useRouter();
  const favoriteIds = useFavoriteRoomIds();
  const { listings, loading, error, reload } = useRenterListingsState();
  const [filter, setFilter] = useState('all');
  const rooms = listings.filter((room) => favoriteIds.includes(room.id));

  const showProperties = filter === 'properties';
  const visible = showProperties
    ? Array.from(new Map(rooms.map(room => [room.propertyId, { ...room, title: room.propertyName }])).values())
    : rooms;

  return (
    <RenterScreen
      active="saved"
      title="Saved Rooms"
      subtitle="Your curated shortlist in Dapitan City."
      headerRight={
        <GlassIconButton
          icon="search-outline"
          iconColor={colors.primary}
          onPress={() => router.push(routes.renterRooms)}
          accessibilityLabel="Search rooms"
          size={44}
        />
      }
    >
      <View style={styles.filters}>
        <FilterTabs options={FILTERS} active={filter} onChange={setFilter} />
      </View>

      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.emptyText}>Loading your shortlist…</Text>
        </View>
      ) : error ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="cloud-offline-outline" size={24} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Couldn&apos;t load your rooms</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <View style={styles.footerAction}>
            <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
          </View>
        </View>
      ) : visible.length ? (
        <View style={styles.list}>
          {visible.map((room) => (
            <SavedRoomCard
              key={room.id}
              room={room}
              onOpen={() => router.push(routes.renterRoom(room.id))}
              onRemove={() => void toggleFavoriteRoom(room.id)}
            />
          ))}
        </View>
      ) : (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name={showProperties ? 'business-outline' : 'heart-outline'}
              size={24}
              color={colors.primary}
            />
          </View>
          <Text style={styles.emptyTitle}>
            {showProperties ? 'No saved properties yet' : 'No saved rooms yet'}
          </Text>
          <Text style={styles.emptyText}>
            {showProperties
              ? 'Properties you save will appear here.'
              : 'Tap the heart on any room to build your shortlist.'}
          </Text>
          <View style={styles.footerAction}>
            <PrimaryButton
              label="Explore Rooms"
              icon="search"
              onPress={() => router.push(routes.renterRooms)}
              accessibilityLabel="Explore rooms"
            />
          </View>
        </View>
      )}
    </RenterScreen>
  );
}
