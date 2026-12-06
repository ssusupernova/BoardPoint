import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { MaintenanceCard } from '@/components/renter/dashboard/MaintenanceCard/MaintenanceCard';
import { routes } from '@/routes';
import { useMaintenanceState } from '@/services/maintenance';
import { colors } from '@/theme';
import { styles } from './MaintenanceScreen.styles';
import { goBackOr } from '@/utils/navigation';

export default function MaintenanceScreen() {
  const router = useRouter();
  const { tickets, loading, error, reload } = useMaintenanceState();

  return (
    <ScreenContainer>
      <PageHeader
        title="Maintenance"
        subtitle="Your reported issues"
        onBack={() => goBackOr(routes.renterDashboard)}
      />

      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.stateText}>Loading your reports…</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{error}</Text>
          <View style={styles.action}>
            <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
          </View>
        </View>
      ) : tickets.length === 0 ? (
        <Text style={styles.emptyText}>
          No maintenance reports yet. Report an issue and your landlord will see it here.
        </Text>
      ) : (
        <View style={styles.list}>
          {tickets.map((ticket) => (
            <MaintenanceCard key={ticket.id} ticket={ticket} />
          ))}
        </View>
      )}

      <View style={styles.action}>
        <OutlineButton
          label="Report a maintenance issue"
          icon="create-outline"
          onPress={() => router.push(routes.renterReportIssue)}
        />
      </View>
    </ScreenContainer>
  );
}
