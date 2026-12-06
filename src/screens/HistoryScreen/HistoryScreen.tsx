import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { TransactionRow } from '@/components/renter/payments/TransactionRow/TransactionRow';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { useRenterBillingState } from '@/services/renterBilling';
import { colors } from '@/theme';
import { styles } from './HistoryScreen.styles';
import { goBackOr } from '@/utils/navigation';

/** Full payment history with a receipt link on every settled transaction. */
export default function HistoryScreen() {
  const router = useRouter();
  const { transactions, loading, error, reload } = useRenterBillingState();

  return (
    <ScreenContainer>
      <PageHeader
        title="Payment history"
        subtitle="Every settled payment on your account"
        onBack={() => goBackOr(routes.renterDashboard)}
      />

      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.stateText}>Loading your payments…</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{error}</Text>
          <View style={styles.stateAction}>
            <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
          </View>
        </View>
      ) : transactions.length === 0 ? (
        <Text style={styles.missing}>No confirmed payments yet.</Text>
      ) : (
        <>
          <Text style={styles.summary}>
            {transactions.length} payments · newest first
          </Text>

          <View style={styles.list}>
            {transactions.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                onPress={() => router.push(routes.renterReceipt(transaction.id))}
              />
            ))}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
