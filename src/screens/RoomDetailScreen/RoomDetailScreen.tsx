import { useCallback, useEffect, useState, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { GlassBackground, GlassCard, GlassIconButton } from '@/components/glass';
import { PropertyLocationPreview } from '@/components/renter/rooms/PropertyLocationPreview/PropertyLocationPreview';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { PrimaryButton } from '@/components/ui/PrimaryButton/PrimaryButton';
import type { RenterListing } from '@/data/renter';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { loadChecklist } from '@/services/checklist';
import { toggleFavoriteRoom, useFavoriteRoomIds } from '@/services/favorites';
import type { GeoPoint } from '@/services/geocode';
import { useRoomRequestState } from '@/services/rentalRequests';
import { fetchRoomListing, type ListingDistanceOrigin } from '@/services/renterListings';
import { recordRoomView } from '@/services/roomInteractions';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { toErrorMessage } from '@/utils/errors';
import { goBackOr } from '@/utils/navigation';
import { styles } from './RoomDetailScreen.styles';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

function amenityIcon(label: string): IoniconName {
  const lower = label.toLowerCase();
  if (lower.includes('wi-fi') || lower.includes('wifi')) return 'wifi-outline';
  if (lower.includes('bath')) return 'sparkles-outline';
  if (lower.includes('air')) return 'snow-outline';
  if (lower.includes('kitchen')) return 'restaurant-outline';
  if (lower.includes('water')) return 'water-outline';
  if (lower.includes('electric')) return 'flash-outline';
  if (lower.includes('furnish')) return 'bed-outline';
  if (lower.includes('laundry')) return 'shirt-outline';
  return 'checkmark-circle-outline';
}

export default function RoomDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuthSession();
  const renterId = session?.user.id ?? null;

  const favoriteIds = useFavoriteRoomIds();
  const requestState = useRoomRequestState(id ?? '');

  const [listingResult, setListingResult] = useState<{
    key: string;
    listing: RenterListing | null;
    error: string | null;
  }>({ key: '', listing: null, error: null });
  const [retry, setRetry] = useState(0);
  const [originPoint, setOriginPoint] = useState<GeoPoint | null>(null);
  const [originLabel, setOriginLabel] = useState('your saved area');
  const [activeSlide, setActiveSlide] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [actionHeight, setActionHeight] = useState(0);

  const slideWidth = Math.min(width - 40, 520);

  const listingKey = `${id ?? ''}|${originPoint?.latitude ?? ''}|${
    originPoint?.longitude ?? ''
  }|${originLabel}|${retry}`;
  const listingFresh = listingResult.key === listingKey;
  const listing = listingFresh ? listingResult.listing : null;
  const loading = Boolean(id) && !listingFresh;
  const loadError = listingFresh ? listingResult.error : null;

  useEffect(() => {
    if (!renterId) return;
    let active = true;
    void loadChecklist(renterId)
      .then((saved) => {
        if (!active || !saved) return;
        setOriginPoint(saved.originPoint ?? null);
        setOriginLabel(saved.originLabel || 'your saved area');
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [renterId]);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (!id) {
      return () => {
        active = false;
      };
    }
    const origin: ListingDistanceOrigin | null = originPoint
      ? { point: originPoint, label: originLabel }
      : null;
    void fetchRoomListing(id, origin)
      .then((room) => {
        if (!active) return;
        setListingResult({
          key: listingKey,
          listing: room,
          error: room ? null : 'This room is no longer available.',
        });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setListingResult({ key: listingKey, listing: null, error: toErrorMessage(cause) });
      });
    return () => {
      active = false;
    };
  }, [id, originPoint, originLabel, listingKey]));

  const listingId = listing?.id;
  useEffect(() => {
    if (!id || !renterId || !listingId) return;
    void recordRoomView(id);
  }, [id, renterId, listingId]);

  if (!id || loading || !listing) {
    return (
      <ScreenContainer>
        <View style={styles.header}>
          <GlassIconButton
            icon="chevron-back"
            onPress={() => goBackOr(routes.renterRooms)}
            accessibilityLabel="Go back"
            size={44}
          />
          <Text style={styles.headerTitle}>Room Details</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.state}>
          {loading ? (
            <>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.stateText}>Loading room details…</Text>
            </>
          ) : (
            <>
              <Text style={styles.stateText}>
                {loadError ?? 'That room could not be found.'}
              </Text>
              {id ? (
                <OutlineButton
                  label="Try again"
                  icon="refresh-outline"
                  onPress={() => setRetry((v) => v + 1)}
                />
              ) : null}
            </>
          )}
        </View>
      </ScreenContainer>
    );
  }

  const gallery =
    listing.galleryUris && listing.galleryUris.length > 0
      ? listing.galleryUris
      : listing.photoUris && listing.photoUris.length > 0
        ? listing.photoUris
        : listing.imageUri
          ? [listing.imageUri]
          : [];
  const isFavorite = favoriteIds.includes(listing.id);
  const stillAvailable = listing.available;
  const hasCoords =
    typeof listing.latitude === 'number' && typeof listing.longitude === 'number';

  const stripItems: { icon: IoniconName; label: string }[] = [
    {
      icon: listing.roomType === 'Private room' ? 'bed-outline' : 'people-outline',
      label: listing.privacy ?? listing.roomType,
    },
  ];
  if (listing.occupancy) {
    stripItems.push({ icon: 'people-outline', label: listing.occupancy });
  }
  const seenLabels = new Set(stripItems.map((i) => i.label.toLowerCase()));
  for (const label of [...(listing.featureBadges ?? []), ...(listing.amenities ?? [])]) {
    if (seenLabels.has(label.toLowerCase())) continue;
    seenLabels.add(label.toLowerCase());
    stripItems.push({ icon: amenityIcon(label), label });
    if (stripItems.length >= 6) break;
  }

  const primaryLabel =
    requestState === 'confirmed'
      ? 'Request Approved • View'
      : requestState === 'pending'
        ? 'Request Pending • View'
        : 'Request to Rent';

  const handlePrimaryAction = () => {
    if (requestState === 'confirmed' || requestState === 'pending') {
      router.push(routes.renterApplications);
      return;
    }
    router.push(routes.renterRequestSummary(listing.id));
  };

  return (
    <GlassBackground style={styles.root}>
      <StatusBar style="dark" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 12, paddingBottom: actionHeight + 20 },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.inner}>
          <View style={styles.header}>
            <GlassIconButton
              icon="chevron-back"
              onPress={() => goBackOr(routes.renterRooms)}
              accessibilityLabel="Go back"
              size={44}
            />
            <Text style={styles.headerTitle} numberOfLines={1}>
              Room Details
            </Text>
            <View style={styles.headerSpacer} />
          </View>

          <View style={styles.galleryWrap}>
            {gallery.length > 0 ? (
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(event) => {
                  const nextIdx = Math.round(
                    event.nativeEvent.contentOffset.x / Math.max(1, slideWidth),
                  );
                  setActiveSlide(nextIdx);
                }}
              >
                {gallery.map((uri, idx) => (
                  <Pressable
                    key={`${uri}-${idx}`}
                    onPress={() => setViewerOpen(true)}
                    style={[styles.gallerySlide, { width: slideWidth }]}
                    accessibilityRole="button"
                    accessibilityLabel={`View photo ${idx + 1} full screen`}
                  >
                    <Image source={{ uri }} style={styles.galleryImage} contentFit="cover" />
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <View style={styles.placeholder}>
                <Ionicons name="bed-outline" size={44} color={colors.primary} />
              </View>
            )}

            <Pressable
              onPress={() => void toggleFavoriteRoom(listing.id)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityState={{ selected: isFavorite }}
              accessibilityLabel={isFavorite ? 'Remove from saved rooms' : 'Save this room'}
              style={styles.favoriteButton}
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={19}
                color={isFavorite ? colors.primary : colors.textPrimary}
              />
            </Pressable>

            {gallery.length > 1 ? (
              <View style={styles.dotsRow} pointerEvents="none">
                {gallery.map((_, idx) => (
                  <View
                    key={`dot-${idx}`}
                    style={[styles.dot, idx === activeSlide && styles.dotActive]}
                  />
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.titleSection}>
            <View style={styles.titlePriceRow}>
              <Text style={styles.title}>{listing.title}</Text>
              <View style={styles.priceWrap}>
                <Text style={styles.price}>{formatPeso(listing.price)}</Text>
                <Text style={styles.perMonth}>/month</Text>
              </View>
            </View>

            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
              <Text style={styles.locationText}>
                {listing.area}
                {listing.distanceKnown ? ` • ${listing.distanceKm.toFixed(1)} km away` : ''}
              </Text>
            </View>

            {listing.description ? (
              <Text style={styles.description}>{listing.description}</Text>
            ) : null}
          </View>

          <View style={styles.stripWrap}>
            <GlassCard tone="strong" style={styles.stripCard}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.stripContent}
              >
                {stripItems.map((item, idx) => (
                  <View key={`${item.label}-${idx}`} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {idx > 0 ? <View style={styles.stripSep} /> : null}
                    <View style={styles.stripItem}>
                      <Ionicons name={item.icon} size={17} color={colors.primary} />
                      <Text style={styles.stripLabel}>{item.label}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </GlassCard>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Landlord</Text>
            <GlassCard tone="strong">
              <View style={styles.landlordRow}>
                <ProfileAvatar
                  name={listing.landlordName ?? listing.propertyName ?? 'Landlord'}
                  size={40}
                />
                <View style={styles.landlordMeta}>
                  <Text style={styles.landlordName} numberOfLines={1}>
                    {listing.landlordName ?? listing.propertyName ?? 'Property Owner'}
                  </Text>
                  <Text style={styles.landlordRole}>Property Owner</Text>
                </View>
                <GlassIconButton
                  icon="document-text-outline"
                  iconColor={colors.primary}
                  onPress={handlePrimaryAction}
                  accessibilityLabel={primaryLabel}
                  size={40}
                  iconSize={18}
                />
              </View>
            </GlassCard>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location</Text>
            <Text style={styles.addressLine}>{listing.addressLine ?? listing.area}</Text>
            {hasCoords ? (
              <PropertyLocationPreview
                point={{
                  latitude: listing.latitude as number,
                  longitude: listing.longitude as number,
                }}
                title={listing.propertyName || listing.title}
              />
            ) : (
              <View style={styles.noCoordsBox}>
                <Ionicons name="location-outline" size={18} color={colors.primary} />
                <Text style={styles.noCoordsText}>
                  Exact map pin coordinates were not published for this listing.
                </Text>
              </View>
            )}
          </View>

          {listing.houseRules && listing.houseRules.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>House rules</Text>
              <View style={styles.rulesList}>
                {listing.houseRules.map((rule) => (
                  <View key={rule} style={styles.ruleRow}>
                    <Ionicons name="checkmark-circle-outline" size={16} color={colors.primary} />
                    <Text style={styles.ruleText}>{rule}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View
        onLayout={({ nativeEvent }) => setActionHeight(nativeEvent.layout.height)}
        style={[
          styles.stickyOuter,
          { paddingBottom: insets.bottom + 14 },
        ]}
      >
        {!stillAvailable && Platform.OS !== 'android' ? (
          <BlurView
            intensity={28}
            tint="light"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View style={styles.stickyInner}>
          {!renterId ? (
            <Text style={styles.closedNotice}>
              Sign in with a renter account to send a rental request.
            </Text>
          ) : !stillAvailable ? (
            <Text style={styles.closedNotice}>
              This room is no longer available for requests.
            </Text>
          ) : null}
          <PrimaryButton
            label={primaryLabel}
            icon={null}
            onPress={handlePrimaryAction}
            disabled={!renterId || (!stillAvailable && requestState === 'none')}
            accessibilityLabel={primaryLabel}
          />
        </View>
      </View>

      <Modal
        visible={viewerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerOpen(false)}
      >
        <View style={styles.viewerBackdrop}>
          <GlassIconButton
            icon="close"
            onPress={() => setViewerOpen(false)}
            accessibilityLabel="Close full screen photo viewer"
            size={44}
            style={[styles.viewerClose, { top: insets.top + 14 }]}
          />
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: activeSlide * width, y: 0 }}
          >
            {gallery.map((uri, idx) => (
              <View
                key={`full-${uri}-${idx}`}
                style={{ width, justifyContent: 'center', alignItems: 'center' }}
              >
                <Image
                  source={{ uri }}
                  style={styles.viewerImage}
                  contentFit="contain"
                />
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </GlassBackground>
  );
}
