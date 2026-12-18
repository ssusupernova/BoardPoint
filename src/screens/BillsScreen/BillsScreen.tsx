import { ActivityIndicator, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import { StatusBadge } from '@/components/renter/StatusBadge/StatusBadge';
import { PaymentHistoryRow } from '@/components/renter/PaymentHistoryRow/PaymentHistoryRow';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { useRenterBillingState } from '@/services/renterBilling';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { formatDisplayDate } from '@/utils/date';
import { statusVariant } from '@/utils/status';
import { styles } from './BillsScreen.styles';
import { goBackOr } from '@/utils/navigation';
import { routes } from '@/routes';

export default function BillsScreen() {
  const { overview, lines, records, loading, error, reload } = useRenterBillingState();

  if (loading) {
    return (
      <ScreenContainer>
        <PageHeader
          title="Bills & payment"
          subtitle="Your current balance"
          onBack={() => goBackOr(routes.renterDashboard)}
        />
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading your bills…</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <PageHeader
        title="Bills & payment"
        subtitle={overview ? `Billing period · ${overview.period}` : 'Your current balance'}
        onBack={() => goBackOr(routes.renterDashboard)}
      />

      {error ? (
        <View style={styles.billCard}>
          <Text style={styles.billMeta}>{error}</Text>
          <View style={styles.errorAction}>
            <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
          </View>
        </View>
      ) : overview ? (
        <View style={styles.billCard}>
          <View style={styles.billHead}>
            <Text style={styles.billLabel}>Amount due</Text>
            <StatusBadge
              text={overview.status}
              variant={statusVariant(overview.status)}
              dot
            />
          </View>
          <Text style={styles.billAmount}>{formatPeso(overview.amountDue)}</Text>
          <Text style={styles.billMeta}>
            For {overview.period} · Due {formatDisplayDate(overview.dueDate)}
          </Text>
        </View>
      ) : (
        <View style={styles.billCard}>
          <View style={styles.billHead}>
            <Text style={styles.billLabel}>Amount due</Text>
            {records.length > 0 ? <StatusBadge text="Paid" variant={statusVariant('Paid')} dot /> : null}
          </View>
          <Text style={styles.billAmount}>{records.length ? formatPeso(0) : '—'}</Text>
          <Text style={styles.billMeta}>No outstanding rent or bills right now.</Text>
        </View>
      )}

      <View style={styles.note}>
        <Ionicons name="information-circle-outline" size={18} color={colors.infoText} />
        <Text style={styles.noteText}>
          Payments are submitted for landlord confirmation. Your balance updates once the
          landlord verifies the payment.
        </Text>
      </View>

      {lines.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Current charges" />
          <View style={styles.list}>
            {lines.map((line) => (
              <View key={line.id} style={styles.line}>
                <View style={styles.lineCopy}>
                  <Text style={styles.lineLabel}>{line.label}</Text>
                  <Text style={styles.lineMeta}>{line.meta}</Text>
                </View>
                <Text style={styles.lineAmount}>{formatPeso(line.amount)}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title="Payment history" />
        {error ? null : records.length > 0 ? (
          <View style={styles.list}>
            {records.map((record) => (
              <PaymentHistoryRow key={record.id} record={record} />
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>No confirmed payments yet.</Text>
        )}
      </View>
    </ScreenContainer>
  );
}
