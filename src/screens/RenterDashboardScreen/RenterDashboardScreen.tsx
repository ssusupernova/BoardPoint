import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { RenterScreen } from '@/components/navigation/RenterScreen/RenterScreen';
import { FindRoomDashboard } from '@/components/renter/dashboard/FindRoomDashboard/FindRoomDashboard';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import { MaintenanceCard } from '@/components/renter/dashboard/MaintenanceCard/MaintenanceCard';
import { PaymentOverviewCard } from '@/components/renter/dashboard/PaymentOverviewCard/PaymentOverviewCard';
import { PropertyCard } from '@/components/renter/dashboard/PropertyCard/PropertyCard';
import { ReminderCard } from '@/components/renter/dashboard/ReminderCard/ReminderCard';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { useMaintenanceTickets } from '@/services/maintenance';
import { useRenterBillingState } from '@/services/renterBilling';
import { colors } from '@/theme';
import { formatLongDate } from '@/utils/date';
import { styles } from './RenterDashboardScreen.styles';

export default function RenterDashboardScreen() {
  const router = useRouter();
  const { session } = useAuthSession();
  const tickets = useMaintenanceTickets();
  const billing = useRenterBillingState();

  if (!session) return null;

  const firstName = session.user.fullName.split(' ')[0] || session.user.username;
  const today = formatLongDate(new Date());

  if (billing.loading) {
    return (
      <RenterScreen active="home">
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </RenterScreen>
    );
  }

  const tenancy = billing.tenancy;

  if (!tenancy) {
    return (
      <RenterScreen active="home">
        <Text style={styles.eyebrow}>Renter dashboard</Text>
        <Text style={styles.date}>{today}</Text>
        <Text style={styles.welcome}>Mabuhay ka, {firstName}!</Text>
        <Text style={styles.welcomeSub}>
          You don&apos;t have a room yet — let&apos;s find one that fits you.
        </Text>
        <FindRoomDashboard userId={session.user.id} />
      </RenterScreen>
    );
  }

  const latestTicket = tickets[0];
  const upcoming = billing.reminders.slice(0, 2);

  return (
    <RenterScreen active="home">
      <Text style={styles.eyebrow}>Renter dashboard</Text>
      <Text style={styles.date}>{today}</Text>
      <Text style={styles.welcome}>Mabuhay ka, {firstName}!</Text>
      <Text style={styles.welcomeSub}>
        Here&apos;s a snapshot of your home, payments, and what&apos;s coming up.
      </Text>

      {billing.error ? <Text style={styles.emptyText}>{billing.error}</Text> : null}

      <View style={styles.section}>
        <SectionHeader title="Your Home" />
        <PropertyCard
          tenancy={tenancy}
          onViewTenancy={() => router.push(routes.renterTenancy)}
        />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Find your next home" />
        <View style={styles.list}>
          <OutlineButton
            label="Recommended rooms for you"
            icon="sparkles"
            onPress={() => router.push(routes.renterRecommended)}
          />
          <OutlineButton
            label="Explore all rooms"
            icon="grid-outline"
            onPress={() => router.push(routes.renterRooms)}
          />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Payment Overview" />
        {billing.overview ? (
          <PaymentOverviewCard
            overview={billing.overview}
            onViewBills={() => router.push(routes.renterBills)}
          />
        ) : (
          <Text style={styles.emptyText}>You&apos;re all paid up for now.</Text>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="Coming Up"
          actionLabel="All updates"
          onAction={() => router.push(routes.renterAlerts)}
        />
        {upcoming.length > 0 ? (
          <View style={styles.list}>
            {upcoming.map((reminder) => (
              <ReminderCard key={reminder.id} reminder={reminder} />
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>No upcoming rent or bills.</Text>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader title="Maintenance" />
        {latestTicket ? (
          <MaintenanceCard
            ticket={latestTicket}
            onPress={() => router.push(routes.renterMaintenance)}
          />
        ) : (
          <Text style={styles.emptyText}>No maintenance reports yet.</Text>
        )}
        <View style={styles.maintenanceAction}>
          <OutlineButton
            label="Report a maintenance issue"
            icon="create-outline"
            onPress={() => router.push(routes.renterReportIssue)}
          />
        </View>
      </View>
    </RenterScreen>
  );
}
