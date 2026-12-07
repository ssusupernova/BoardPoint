import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ImageGallery } from '@/components/common/ImageGallery/ImageGallery';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { StatusBadge } from '@/components/renter/StatusBadge/StatusBadge';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { PrimaryButton } from '@/components/ui/PrimaryButton/PrimaryButton';
import type { RenterListing } from '@/data/renter';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { loadChecklist, type RenterChecklist } from '@/services/checklist';
import { toggleFavoriteRoom, useFavoriteRoomIds } from '@/services/favorites';
import type { GeoPoint } from '@/services/geocode';
import { scoreListing } from '@/services/recommendations';
import {
  submitRentalRequest,
  useIsVerifiedRenter,
  useRoomRequestState,
} from '@/services/rentalRequests';
import { fetchRoomListing, type ListingDistanceOrigin } from '@/services/renterListings';
import { recordRoomView } from '@/services/roomInteractions';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { toErrorMessage } from '@/utils/errors';
import {
  estimateTravelMinutes,
  formatDistanceKm,
  formatTravelDuration,
} from '@/utils/distance';
import { styles } from './RoomDetailScreen.styles';
import { goBackOr } from '@/utils/navigation';
import { useCurrentLocation } from '@/hooks/useCurrentLocation';

export default function RoomDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuthSession();
  const renterId = session?.user.id ?? null;

  const favoriteIds = useFavoriteRoomIds();
  const requestState = useRoomRequestState(id ?? '');
  const isVerified = useIsVerifiedRenter();

  const [listingResult, setListingResult] = useState<{
    key: string;
    listing: RenterListing | null;
    error: string | null;
  }>({ key: '', listing: null, error: null });
  const [checklist, setChecklist] = useState<RenterChecklist | null>(null);
  const [retry, setRetry] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [originPoint, setOriginPoint] = useState<GeoPoint | null>(null);
  const [originLabel, setOriginLabel] = useState('your saved area');
  const { loading: locating, error: locationError, getLocation } = useCurrentLocation();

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
        if (!active) return;
        setChecklist(saved);
        setOriginPoint(saved?.originPoint ?? null);
        setOriginLabel(saved?.originLabel || 'your saved area');
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [renterId]);

  useEffect(() => {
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
  }, [id, originPoint, originLabel, listingKey]);

  const handleUseCurrentLocation = async () => {
    const point = await getLocation();
    if (point) {
      setOriginPoint(point);
      setOriginLabel('your current location');
    }
  };

  const viewedRoomRef = useRef<string | null>(null);
  useEffect(() => {
    if (!id || !renterId || !listing) return;
    if (viewedRoomRef.current === id) return;
    viewedRoomRef.current = id;
    void recordRoomView(id);
  }, [id, renterId, listing]);

  const requestClosedReason = !renterId
    ? 'Sign in with a renter account to send a rental request.'
    : listing && !listing.available
      ? 'This room is no longer available, so requests are closed.'
      : null;

  const handleRequest = useCallback(async () => {
    if (!listing || submitting || !renterId) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitRentalRequest({
        roomId: listing.id,
        roomTitle: listing.roomLabel ?? 'Room',
        propertyName: listing.propertyName || listing.title,
        address: listing.area,
        monthlyRent: listing.price,
      });
    } catch (cause) {
      setSubmitError(toErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }, [listing, renterId, submitting]);

  if (!id) {
    return (
      <ScreenContainer>
        <PageHeader title="Room details" onBack={() => goBackOr(routes.renterRooms)} />
        <View style={styles.state}>
          <Text style={styles.stateText}>That room could not be found.</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (loading) {
    return (
      <ScreenContainer>
        <PageHeader title="Room details" onBack={() => goBackOr(routes.renterRooms)} />
        <View style={styles.state}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.stateText}>Loading room details…</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (!listing) {
    return (
      <ScreenContainer>
        <PageHeader title="Room details" onBack={() => goBackOr(routes.renterRooms)} />
        <View style={styles.state}>
          <Text style={styles.stateText}>{loadError ?? 'This room is no longer available.'}</Text>
          <OutlineButton
            label="Try again"
            icon="refresh-outline"
            onPress={() => setRetry((value) => value + 1)}
          />
        </View>
      </ScreenContainer>
    );
  }

  const isFavorite = favoriteIds.includes(listing.id);
  const stillAvailable = listing.available;
  const scored = checklist ? scoreListing(listing, checklist) : null;

  const details = [listing.roomLabel, listing.privacy, listing.occupancy]
    .filter(Boolean)
    .join(' · ');

  const distance = listing.distanceKnown
    ? `${formatDistanceKm(listing.distanceKm)} · about ${formatTravelDuration(
        estimateTravelMinutes(listing.distanceKm, 'vehicle'),
      )} by vehicle from ${listing.distanceFromLabel ?? originLabel}`
    : `Located in ${listing.area}`;

  const requestDisabled =
    submitting || !renterId || !stillAvailable || requestState === 'pending' || requestState === 'confirmed';

  return (
    <ScreenContainer>
      <PageHeader title="Room details" onBack={() => goBackOr(routes.renterRooms)} />

      <ImageGallery
        photos={
          listing.photoUris && listing.photoUris.length > 0
            ? listing.photoUris
            : listing.imageUri
              ? [listing.imageUri]
              : []
        }
        style={styles.media}
        imageStyle={styles.image}
        accessibilityLabel={`View photos of ${listing.title}`}
      >
        {listing.availabilityLabel ? (
          <View style={styles.availability}>
            <Ionicons name="calendar-outline" size={12} color={colors.primary} />
            <Text style={styles.availabilityText}>{listing.availabilityLabel}</Text>
          </View>
        ) : null}

        <Pressable
          onPress={() => void toggleFavoriteRoom(listing.id)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityState={{ selected: isFavorite }}
          accessibilityLabel={isFavorite ? 'Remove from saved rooms' : 'Save this room'}
          style={({ pressed }) => [styles.favorite, pressed && styles.favoritePressed]}
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={20}
            color={colors.primary}
          />
        </Pressable>
      </ImageGallery>

      <View style={styles.head}>
        <Text style={styles.title}>{listing.title}</Text>

        {details ? <Text style={styles.details}>{details}</Text> : null}

        {listing.propertyName ? (
          <Text style={styles.property}>{listing.propertyName}</Text>
        ) : null}

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
          <Text style={styles.location}>{listing.area}</Text>
        </View>
      </View>

      <View style={styles.rentRow}>
        <Text style={styles.rent}>{formatPeso(listing.price)}</Text>
        <Text style={styles.perMonth}>/month</Text>
      </View>

      {isVerified ? (
        <View style={styles.badges}>
          <StatusBadge text="Verified renter" variant="success" />
        </View>
      ) : null}

      {listing.featureBadges?.length ? (
        <View style={styles.badges}>
          {listing.featureBadges.map((badge) => (
            <StatusBadge key={badge} text={badge} variant="neutral" />
          ))}
        </View>
      ) : null}

      {listing.amenities?.length ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What&apos;s included</Text>

          {listing.amenities.map((amenity) => (
            <View key={amenity} style={styles.amenityRow}>
              <Ionicons
                name="checkmark-circle-outline"
                size={16}
                color={colors.primary}
              />
              <Text style={styles.amenityText}>{amenity}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <View style={styles.metaRow}>
          <Ionicons name="navigate-outline" size={15} color={colors.textSecondary} />
          <Text style={styles.metaText}>{distance}</Text>
        </View>
        <Pressable
          onPress={() => void handleUseCurrentLocation()}
          disabled={locating}
          accessibilityRole="button"
          accessibilityLabel="Calculate distance from my current location"
          style={({ pressed }) => [
            styles.requestButton,
            pressed && !locating ? styles.requestButtonPressed : null,
            locating ? styles.requestButtonDisabled : null,
          ]}
        >
          <Ionicons name="locate-outline" size={16} color={colors.primary} />
          <Text style={styles.requestButtonLabel}>
            {locating ? 'Getting your location...' : 'Use my current location'}
          </Text>
        </Pressable>
        {locationError ? <Text style={styles.submitError}>{locationError}</Text> : null}

        {scored ? (
          <View style={styles.metaRow}>
            <Ionicons name="sparkles-outline" size={15} color={colors.textSecondary} />
            <Text style={styles.metaText}>
              {scored.matchPercent}% match with your checklist
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.action}>
        {submitError ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={16} color={colors.error} />
            <Text style={styles.errorText}>{submitError}</Text>
          </View>
        ) : null}

        {requestState === 'confirmed' ? (
          <View style={styles.statusCard}>
            <StatusBadge text="Approved" variant="success" dot />

            <Text style={styles.statusText}>
              Your rental request has been approved. Check your applications for the latest
              details.
            </Text>

            <PrimaryButton
              label="View my requests"
              icon="list-outline"
              onPress={() => router.push(routes.renterApplications)}
            />
          </View>
        ) : requestState === 'pending' ? (
          <View style={styles.statusCard}>
            <StatusBadge text="Pending" variant="info" dot />

            <Text style={styles.statusText}>
              Your request is awaiting the landlord&apos;s review.
            </Text>

            <PrimaryButton
              label="View my requests"
              icon="list-outline"
              onPress={() => router.push(routes.renterApplications)}
            />
          </View>
        ) : requestState === 'declined' ? (
          <View style={styles.statusCard}>
            <StatusBadge text="Declined" variant="neutral" />

            <Text style={styles.statusText}>
              Your previous request was not approved. You can try again if the room is still
              available.
            </Text>

            <PrimaryButton
              label="Request again"
              icon="refresh-outline"
              onPress={() => void handleRequest()}
              loading={submitting}
              disabled={!stillAvailable || !renterId || submitting}
            />
          </View>
        ) : (
          <>
            {requestClosedReason ? (
              <View style={styles.closedReason}>
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={colors.textSecondary}
                />
                <Text style={styles.closedReasonText}>{requestClosedReason}</Text>
              </View>
            ) : null}

            <PrimaryButton
              label="Send rental request"
              icon="paper-plane-outline"
              onPress={() => void handleRequest()}
              loading={submitting}
              disabled={requestDisabled}
              accessibilityLabel={`Send a rental request for ${listing.title}`}
            />
          </>
        )}

        <View style={styles.secondaryAction}>
          <PrimaryButton
            label={isFavorite ? 'Saved to favorites' : 'Save this room'}
            icon="heart-outline"
            onPress={() => void toggleFavoriteRoom(listing.id)}
          />
        </View>
      </View>

      <Text style={styles.note}>
        {!stillAvailable
          ? 'This room may no longer be available. Browse similar rooms in Recommended Rooms.'
          : requestState === 'pending'
            ? 'The landlord will review your request. You can check its status in your applications.'
            : requestState === 'confirmed'
              ? 'Your rental request has been approved. Check your applications for more information.'
              : 'Sending a request lets the landlord review your rental application. Approval may unlock your Verified Renter badge.'}
      </Text>
    </ScreenContainer>
  );
}
