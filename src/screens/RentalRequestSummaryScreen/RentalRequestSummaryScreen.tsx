import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import { countEdit } from '@/utils/numeric';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ErrorBanner } from '@/components/auth/ErrorBanner/ErrorBanner';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { GlassCard, GlassIconButton } from '@/components/glass';
import { InlineMoveInCalendar } from '@/components/renter/InlineMoveInCalendar/InlineMoveInCalendar';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { PrimaryButton } from '@/components/ui/PrimaryButton/PrimaryButton';
import type { RenterListing } from '@/data/renter';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { loadChecklist } from '@/services/checklist';
import { submitRentalRequest, useRoomRequestState } from '@/services/rentalRequests';
import { fetchRoomListing } from '@/services/renterListings';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { formatDisplayDate, manilaDate, parseISODate, toISODate } from '@/utils/date';
import { toErrorMessage } from '@/utils/errors';
import { goBackOr } from '@/utils/navigation';
import { styles } from './RentalRequestSummaryScreen.styles';

function defaultMoveInIso(): string {
  const date = parseISODate(manilaDate())!;
  date.setDate(date.getDate() + 14);
  return toISODate(date);
}

/**
 * Rental Request Summary: reproduces the compact Book Summary visual structure
 * (wide photo card, central inline calendar, compact rental info, and wide
 * caramel confirmation pill) while preserving BoardPoint's landlord-approval
 * rental request workflow.
 */
export default function RentalRequestSummaryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuthSession();
  const renterId = session?.user.id ?? null;

  const requestState = useRoomRequestState(id ?? '');
  const [listing, setListing] = useState<RenterListing | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moveInDate, setMoveInDate] = useState<string>(defaultMoveInIso);
  const [occupants, setOccupants] = useState('1');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!renterId) return;
    let active = true;
    void loadChecklist(renterId)
      .then((saved) => {
        if (active && saved?.moveInDate && saved.moveInDate >= manilaDate()) {
          setMoveInDate(saved.moveInDate);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [renterId]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void fetchRoomListing(id)
      .then((room) => {
        if (!active) return;
        setListing(room);
        setLoadError(room ? null : 'This room is no longer available.');
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setLoadError(toErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async () => {
    if (!listing || listing.id !== id || !renterId || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitRentalRequest({
        roomId: listing.id,
        moveInDate, occupants, message,
        monthlyRent: listing.price,
      });
      router.replace(routes.renterApplications);
    } catch (cause) {
      setSubmitError(toErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !listing) {
    return (
      <ScreenContainer>
        <View style={styles.header}>
          <GlassIconButton
            icon="chevron-back"
            onPress={() => goBackOr(routes.renterRooms)}
            accessibilityLabel="Go back"
            size={44}
          />
          <Text style={styles.headerTitle}>Rental Summary</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.state}>
          {loading ? (
            <>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.stateText}>Preparing rental summary…</Text>
            </>
          ) : (
            <>
              <Text style={styles.stateText}>
                {loadError ?? 'Unable to load this room.'}
              </Text>
              <OutlineButton
                label="Back to rooms"
                icon="arrow-back"
                onPress={() => router.replace(routes.renterRooms)}
              />
            </>
          )}
        </View>
      </ScreenContainer>
    );
  }

  const alreadyRequested = requestState === 'pending' || requestState === 'confirmed';

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <GlassIconButton
          icon="chevron-back"
          onPress={() => goBackOr(routes.renterRoom(listing.id))}
          accessibilityLabel="Go back"
          size={44}
        />
        <Text style={styles.headerTitle} numberOfLines={1}>
          Rental Summary
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.photoCard}>
        {listing.imageUri ? (
          <Image source={{ uri: listing.imageUri }} style={styles.photo} contentFit="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="bed-outline" size={38} color={colors.primary} />
          </View>
        )}

        <LinearGradient
          colors={['rgba(42, 28, 19, 0)', 'rgba(42, 28, 19, 0.78)']}
          style={styles.photoGradient}
          pointerEvents="none"
        />

        <View style={styles.photoOverlay}>
          <View style={styles.photoCopy}>
            <Text style={styles.photoTitle} numberOfLines={1}>
              {listing.title}
            </Text>
            <View style={styles.photoLocRow}>
              <Ionicons name="location-outline" size={12} color="rgba(255, 253, 249, 0.88)" />
              <Text style={styles.photoLocation} numberOfLines={1}>
                {listing.area}
              </Text>
            </View>
          </View>
          <View style={styles.photoPricePill}>
            <Text style={styles.photoPriceText}>{formatPeso(listing.price)}/mo</Text>
          </View>
        </View>
      </View>

      <View style={styles.calendarSection}>
        <Text style={styles.sectionLabel}>Preferred move-in date</Text>
        <InlineMoveInCalendar value={moveInDate} onSelect={setMoveInDate} />
        {!alreadyRequested && <>
          <Text style={styles.sectionLabel}>Occupants (maximum {listing.maxCapacity})</Text>
          <TextInput accessibilityLabel="Occupants" value={occupants} keyboardType="number-pad"
            style={{ padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12 }}
            onChangeText={text => { if (countEdit(text, listing.maxCapacity)) setOccupants(text); }} />
          <Text style={styles.sectionLabel}>Message (optional)</Text>
          <TextInput accessibilityLabel="Message to landlord" value={message} maxLength={1000} multiline
            style={{ padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12 }} onChangeText={setMessage} />
        </>}
      </View>

      <GlassCard tone="strong" style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Move-in date</Text>
          <Text style={styles.summaryValue}>
            {formatDisplayDate(moveInDate) || moveInDate}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Monthly rent</Text>
          <Text style={styles.summaryPrice}>{formatPeso(listing.price)}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Request status</Text>
          <Text style={styles.summaryValue}>
            {alreadyRequested
              ? requestState === 'confirmed'
                ? 'Approved'
                : 'Pending landlord review'
              : 'Landlord approval required'}
          </Text>
        </View>
      </GlassCard>

      {submitError ? (
        <View style={styles.errorWrap}>
          <ErrorBanner message={submitError} />
        </View>
      ) : null}

      <View style={styles.ctaWrap}>
        {alreadyRequested ? (
          <PrimaryButton
            label="View my rental requests"
            icon={null}
            onPress={() => router.replace(routes.renterApplications)}
          />
        ) : (
          <PrimaryButton
            label="Submit Rental Request"
            icon={null}
            onPress={() => void handleSubmit()}
            loading={submitting}
            disabled={!renterId || !listing.available}
            accessibilityLabel={`Submit rental request for ${listing.title}`}
          />
        )}
        <Text style={styles.priceCaption}>
          {formatPeso(listing.price)} / month · Approval reserves your place. Billing starts at move-in.
        </Text>
      </View>
    </ScreenContainer>
  );
}
