import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { RequestCard } from '@/components/renter/rooms/RequestCard/RequestCard';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import type { RentalRequest } from '@/data/renter';
import { routes } from '@/routes';
import {
  cancelRentalRequest,
  hasApprovedRequest,
  useRentalRequestsState,
} from '@/services/rentalRequests';
import { colors } from '@/theme';
import { toErrorMessage } from '@/utils/errors';
import { styles } from './MyRequestsScreen.styles';
import { goBackOr } from '@/utils/navigation';

/**
 * The renter's rental requests and confirmed registrations. An empty list means
 * they still need to find a room, so it funnels them to Recommended Rooms.
 */
export default function MyRequestsScreen() {
  const router = useRouter();
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  const { requests, ready, error, reload } = useRentalRequestsState();
  const list = requestId ? requests.filter(r => r.id === requestId) : requests;
  const approved = hasApprovedRequest(list);

  async function withdraw(request: RentalRequest): Promise<void> {
    await cancelRentalRequest(request.id);
  }

  function handleCancel(request: RentalRequest) {
    const message = `Withdraw your request for ${request.roomTitle} (${request.propertyName})? You can then submit a new request.`;
    if (Platform.OS === 'web') {
      if (window.confirm(message)) void withdraw(request).catch(error => window.alert(toErrorMessage(error)));
      return;
    }
    Alert.alert(
      'Withdraw request?',
      message,
      [
        { text: 'Keep request', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: () => {
            void withdraw(request).catch((error: unknown) => {
              Alert.alert('Could not withdraw', toErrorMessage(error));
            });
          },
        },
      ]
    );
  }

  return (
    <ScreenContainer>
      <PageHeader
        title="My requests"
        subtitle="Rooms you've asked to reserve"
        onBack={() => goBackOr(routes.renterDashboard)}
      />

      {error ? <View style={styles.empty}>
        <Text accessibilityRole="alert">{error}</Text><OutlineButton label="Retry" onPress={() => void reload()} />
      </View> : !ready ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading your requests…</Text>
        </View>
      ) : list.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{requestId ? 'Request unavailable' : 'No requests yet'}</Text>
          <Text style={styles.emptyText}>
            Browse rooms matched to your preferences and send your first request.
          </Text>
          <View style={styles.emptyAction}>
            <OutlineButton
              label="See recommended rooms"
              icon="sparkles-outline"
              onPress={() => router.push(routes.renterRecommended)}
            />
          </View>
        </View>
      ) : (
        <>
          <Text style={styles.summary}>
            {list.length} {list.length === 1 ? 'request' : 'requests'}
          </Text>

          {approved ? (
            <View style={styles.banner}>
              <Ionicons name="shield-checkmark" size={18} color={colors.successText} />
              <Text style={styles.bannerText}>
                Request approved. Check your tenancy for move-in status.
              </Text>
            </View>
          ) : null}

          <View style={styles.list}>
            {list.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onOpenRoom={() => router.push(routes.renterRoom(request.roomId))}
                onCancel={() => handleCancel(request)}
              />
            ))}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
