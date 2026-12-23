import { useMemo, useState } from 'react';
import { tabClearance } from '@/components/navigation/FloatingBottomNavigation/FloatingBottomNavigation.styles';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CompactSelectField } from '@/components/common/CompactSelectField/CompactSelectField';
import { useAuthSession } from '@/services/auth';
import {
  canViewProperty,
  toPropertyViews,
  useLandlordData,
  useLandlordDataReady,
  type ListingStatus,
  type PropertyView,
} from '@/services/landlordData';
import {
  landlordPropertyDetails,
  landlordRoomForm,
  routes,
} from '@/routes';
import { listingPhotoPublicUrl } from '@/services/propertyMedia';
import { ListingStatusBadge } from '@/components/landlord/ListingStatusBadge';
import { LANDLORD_THEME, styles } from '@/styles/landlord/styles';
import { propertyListStyles as st } from './PropertyListScreen.styles';

type StatusFilter = 'all' | ListingStatus;
type AvailabilityFilter = 'all' | 'vacant' | 'occupied';

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'Published', label: 'Published' },
  { key: 'Draft', label: 'Draft' },
  { key: 'Inactive', label: 'Inactive' },
  { key: 'Archived', label: 'Archived' },
];

const AVAILABILITY_FILTERS: { key: AvailabilityFilter; label: string }[] = [
  { key: 'all', label: 'Any availability' },
  { key: 'vacant', label: 'With vacancy' },
  { key: 'occupied', label: 'Fully occupied' },
];

export default function PropertyListScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuthSession();
  const landlordId = session?.user?.id;
  const data = useLandlordData();
  const ready = useLandlordDataReady('properties');
  const tenantsReady = useLandlordDataReady('tenancies');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>('all');
  const [roomPickerProperty, setRoomPickerProperty] = useState<PropertyView | null>(null);

  const handleEditRoom = (property: PropertyView) => {
    if (property.rooms.length === 0) {
      router.push(landlordRoomForm(undefined, property.id));
      return;
    }
    if (property.rooms.length === 1) {
      router.push(landlordRoomForm(property.rooms[0].id, property.id));
      return;
    }
    setRoomPickerProperty(property);
  };

  const properties = useMemo(
    () => toPropertyViews(data).filter((property) => canViewProperty(property, landlordId)),
    [data, landlordId]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: properties.length };
    for (const property of properties) {
      counts[property.listingStatus] = (counts[property.listingStatus] ?? 0) + 1;
    }
    return counts;
  }, [properties]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter((property) => {
      if (statusFilter !== 'all' && property.listingStatus !== statusFilter) return false;
      if (tenantsReady && availabilityFilter === 'vacant' && property.availableRooms === 0) return false;
      if (tenantsReady && availabilityFilter === 'occupied' && (!property.totalRooms || property.rooms.some(room => room.availability !== 'Occupied'))) return false;
      if (!q) return true;
      return [property.name, property.address, property.city, property.barangay]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(q));
    });
  }, [properties, query, statusFilter, availabilityFilter, tenantsReady]);

  const occupied = properties.reduce((sum, p) => sum + p.occupiedRooms, 0);
  const available = properties.reduce((sum, p) => sum + p.availableRooms, 0);
  const totalRooms = properties.reduce((sum, p) => sum + p.totalRooms, 0);

  const renderCard = (property: PropertyView) => {
    const cover = listingPhotoPublicUrl(property.photos[0] ?? property.imageUri);
    return (
      <View key={property.id} style={st.card}>
        <Pressable
          onPress={() => router.push(landlordPropertyDetails(property.id))}
          accessibilityRole="button"
          accessibilityLabel={`${property.name}, ${property.listingStatus}, ${property.totalRooms} rooms`}
        >
          <View style={st.coverWrap}>
            {cover ? (
              <Image source={{ uri: cover }} style={st.cover} contentFit="cover" transition={180} />
            ) : (
              <View style={st.coverPlaceholder}>
                <Ionicons name="business-outline" size={30} color={LANDLORD_THEME.primaryDark} />
              </View>
            )}
            <View style={st.coverStatus}>
              <ListingStatusBadge status={property.listingStatus} moderation={property.moderationStatus} />
            </View>
          </View>

          <Text style={st.cardName} numberOfLines={1}>
            {property.name}
          </Text>

          <View style={st.addressRow}>
            <Ionicons name="location-outline" size={13} color={LANDLORD_THEME.textMuted} />
            <Text style={st.addressText} numberOfLines={2}>
              {property.address}
            </Text>
          </View>

          <View style={st.countsRow}>
            <View style={[st.countPill, st.countPillPeach]}>
              <Ionicons name="grid-outline" size={11} color={LANDLORD_THEME.badgePeachText} />
              <Text style={[st.countPillText, st.countPillTextPeach]}>
                {property.totalRooms} rooms
              </Text>
            </View>
            <View style={st.countPill}>
              <Ionicons name="people-outline" size={11} color={LANDLORD_THEME.textSecondary} />
              <Text style={st.countPillText}>{tenantsReady ? property.occupiedRooms : '—'} occupied</Text>
            </View>
            <View style={[st.countPill, st.countPillBlue]}>
              <Ionicons name="key-outline" size={11} color={LANDLORD_THEME.badgeBlueText} />
              <Text style={[st.countPillText, st.countPillTextBlue]}>
                {tenantsReady ? property.availableRooms : '—'} available
              </Text>
            </View>
          </View>
        </Pressable>

        <View style={st.actionsRow}>
          <Pressable
            onPress={() => handleEditRoom(property)}
            style={({ pressed }) => [st.actionButton, pressed && st.actionButtonPressed]}
            accessibilityRole="button"
            accessibilityLabel={
              property.rooms.length === 0
                ? `Add room to ${property.name}`
                : `Edit room in ${property.name}`
            }
          >
            <Ionicons
              name={property.rooms.length === 0 ? 'add-circle-outline' : 'create-outline'}
              size={14}
              color={LANDLORD_THEME.primaryDark}
            />
            <Text style={st.actionButtonText}>
              {property.rooms.length === 0 ? 'Add Room' : 'Edit Room'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push(landlordPropertyDetails(property.id))}
            style={({ pressed }) => [
              st.actionButton,
              st.actionButtonPrimary,
              pressed && st.actionButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`View details of ${property.name}`}
          >
            <Text style={[st.actionButtonText, st.actionButtonTextPrimary]}>View Details</Text>
            <Ionicons name="chevron-forward" size={14} color={LANDLORD_THEME.onPrimary} />
          </Pressable>
        </View>
      </View>
    );
  };

  if (!ready) {
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <StatusBar style="dark" />
        <ActivityIndicator color={LANDLORD_THEME.primaryDark} />
        <Text style={{ marginTop: 12, color: LANDLORD_THEME.textSecondary }}>
          Loading properties…
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 16,
            paddingBottom: tabClearance(insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.inner}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.logoIconContainer}>
              <Ionicons name="business" size={22} color={LANDLORD_THEME.onPrimary} />
            </View>
            <View style={st.headerTextCol}>
              <Text style={styles.brandTitle}>My Properties</Text>
              <Text style={styles.brandSubtitle}>OWNED & MANAGED LISTINGS</Text>
            </View>
            <Pressable
              onPress={() => router.push(routes.landlordPropertyMap)}
              style={({ pressed }) => [st.headerMapButton, pressed && st.headerMapButtonPressed]}
              accessibilityRole="button"
              accessibilityLabel="Open property map"
            >
              <Ionicons name="map-outline" size={17} color={LANDLORD_THEME.badgeBlueText} />
            </Pressable>
            {properties.length > 0 && <Pressable
              onPress={() => router.push(routes.landlordAddProperty)}
              style={({ pressed }) => [st.headerAction, pressed && st.headerActionPressed]}
              accessibilityRole="button"
              accessibilityLabel="Add property"
            >
              <Ionicons name="add" size={16} color={LANDLORD_THEME.onPrimary} />
              <Text style={st.headerActionText}>Add</Text>
            </Pressable>}
          </View>

          {/* Portfolio Stats */}
          <View style={styles.greetingCard}>
            <Text style={styles.greetingTitle}>
              {properties.length} {properties.length === 1 ? 'Property' : 'Properties'}
            </Text>
            <Text style={styles.greetingSubtitle}>
              {totalRooms === 0
                ? 'Add rooms to a property to start tracking occupancy.'
                : !tenantsReady ? 'Occupancy unavailable.' : `${occupied} of ${totalRooms} rooms have occupants. ${available} have free places.`}
            </Text>
          </View>

          {/* Search */}
          <View style={st.searchBar}>
            <Ionicons name="search-outline" size={17} color={LANDLORD_THEME.textMuted} />
            <TextInput
              style={st.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search by name, address, or barangay"
              placeholderTextColor={LANDLORD_THEME.textMuted}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Search properties"
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => setQuery('')}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <Ionicons name="close-circle" size={17} color={LANDLORD_THEME.textMuted} />
              </Pressable>
            ) : null}
          </View>

          {/* Compact dropdown filters */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
            <CompactSelectField
              label="Listing status"
              value={statusFilter}
              options={STATUS_FILTERS.map((f) => ({
                label: `${f.label} (${statusCounts[f.key] ?? 0})`,
                value: f.key,
              }))}
              onSelect={(value) => setStatusFilter(value as StatusFilter)}
            />
            <CompactSelectField
              label="Availability"
              value={availabilityFilter}
              disabled={!tenantsReady}
              options={AVAILABILITY_FILTERS.map((f) => ({
                label: f.label,
                value: f.key,
              }))}
              onSelect={(value) => setAvailabilityFilter(value as AvailabilityFilter)}
            />
          </View>

          {/* Cards */}
          <View style={st.listContainer}>
            {filtered.length === 0 ? (
              <View style={st.emptyCard}>
                <Ionicons name="search-outline" size={24} color={LANDLORD_THEME.primaryDark} />
                <Text style={st.emptyTitle}>
                  {properties.length === 0 ? 'No properties yet' : 'No matching properties'}
                </Text>
                <Text style={st.emptyBody}>
                  {properties.length === 0
                    ? 'Add your first boarding house to start tracking rooms, tenants, and occupancy.'
                    : 'Try a different search term or clear the filters.'}
                </Text>
                {properties.length === 0 ? (
                  <Pressable
                    onPress={() => router.push(routes.landlordAddProperty)}
                    style={({ pressed }) => [st.emptyButton, pressed && st.emptyButtonPressed]}
                    accessibilityRole="button"
                    accessibilityLabel="Add your first property"
                  >
                    <Ionicons name="add" size={16} color={LANDLORD_THEME.onPrimary} />
                    <Text style={st.emptyButtonText}>Add Property</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              filtered.map(renderCard)
            )}
          </View>
        </View>
      </ScrollView>


      <Modal
        visible={roomPickerProperty !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRoomPickerProperty(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(74, 52, 37, 0.38)',
            paddingVertical: Math.max(insets.top, insets.bottom, 16),
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Cancel room selection" accessibilityRole="button" onPress={() => setRoomPickerProperty(null)} />
          <View
            style={{
              width: '100%',
              maxWidth: 360,
              maxHeight: '85%',
              backgroundColor: LANDLORD_THEME.surface,
              borderRadius: 20,
              padding: 18,
              gap: 10,
            }}
          >
            <Text style={styles.greetingTitle}>
              Select room to edit
            </Text>
            <Text style={styles.greetingSubtitle}>
              {roomPickerProperty?.name}
            </Text>
            <ScrollView style={{ maxHeight: 280, flexShrink: 1 }} keyboardShouldPersistTaps="handled">
              {(roomPickerProperty?.rooms ?? []).map((room) => (
                <Pressable
                  key={room.id}
                  accessibilityRole="button"
                  onPress={() => {
                    const propId = roomPickerProperty?.id;
                    setRoomPickerProperty(null);
                    if (propId) router.push(landlordRoomForm(room.id, propId));
                  }}
                  style={({ pressed }) => [
                    st.actionButton,
                    { flex: 0, minHeight: 46, justifyContent: 'space-between', marginBottom: 8, paddingHorizontal: 12 },
                    pressed && st.actionButtonPressed,
                  ]}
                >
                  <Text style={[st.actionButtonText, {flexShrink:1}]} numberOfLines={2}>{room.label}</Text>
                  <Ionicons name="chevron-forward" size={14} color={LANDLORD_THEME.primaryDark} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
