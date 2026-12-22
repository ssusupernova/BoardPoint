import { ActivityIndicator, Text, View } from 'react-native';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { StatusBadge } from '@/components/renter/StatusBadge/StatusBadge';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { useRenterBillingState } from '@/services/renterBilling';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { formatDisplayDate } from '@/utils/date';
import { statusVariant } from '@/utils/status';
import { styles } from './TenancyScreen.styles';
import { goBackOr } from '@/utils/navigation';
import { routes } from '@/routes';

export default function TenancyScreen() {
  const { tenancy, loading, error, reload } = useRenterBillingState(true);

  if (loading) {
    return (
      <ScreenContainer>
        <PageHeader
          title="Tenancy"
          subtitle="Your current rental agreement"
          onBack={() => goBackOr(routes.renterDashboard)}
        />
        <View style={styles.card}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (!tenancy) {
    return (
      <ScreenContainer>
        <PageHeader
          title="Tenancy"
          subtitle="Your current rental agreement"
          onBack={() => goBackOr(routes.renterDashboard)}
        />
        <View style={styles.card}>
          <Text style={styles.rowValue}>
            {error
              ? error
              : 'No reservation or active tenancy yet.'}
          </Text>
          {error ? (
            <View style={styles.retry}>
              <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
            </View>
          ) : null}
        </View>
      </ScreenContainer>
    );
  }

  const rows = [
    { label: 'Property', value: tenancy.propertyName },
    { label: 'Unit', value: tenancy.unitLabel },
    { label: 'Address', value: tenancy.address },
    { label: 'Monthly rent', value: `${formatPeso(tenancy.monthlyRent)} / month` },
    { label: 'Occupants', value: String(tenancy.occupantCount) },
    { label: tenancy.status === 'Reserved' ? 'Move-in date' : 'Lease started', value: formatDisplayDate(tenancy.leaseStartedAt) },
    {
      label: 'Lease ends',
      value: tenancy.leaseEndsAt ? formatDisplayDate(tenancy.leaseEndsAt) : 'Open-ended',
    },
  ].filter((row) => row.value);

  return (
    <ScreenContainer>
      <PageHeader
        title="Tenancy"
        subtitle="Your current rental agreement"
        onBack={() => goBackOr(routes.renterDashboard)}
      />

      <View style={styles.card}>
        <View style={styles.headRow}>
          <Text style={styles.property} numberOfLines={1}>
            {tenancy.propertyName}
          </Text>
          <StatusBadge
            text={tenancy.status}
            variant={statusVariant(tenancy.status)}
            dot
          />
        </View>

        {rows.map((row, index) => (
          <View key={row.label}>
            {index > 0 ? <View style={styles.divider} /> : null}
            <View style={styles.row}>
              <Text style={styles.rowLabel}>{row.label}</Text>
              <Text style={styles.rowValue}>{row.value}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScreenContainer>
  );
}
