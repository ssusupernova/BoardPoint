import { useState, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Alert } from '@/utils/alert';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { RenterScreen } from '@/components/navigation/RenterScreen/RenterScreen';
import { StatusBadge } from '@/components/renter/StatusBadge/StatusBadge';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { useSelectedPaymentMethod } from '@/services/paymentMethods';
import { submitOutstandingPayments, useRenterBillingState } from '@/services/renterBilling';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { statusVariant } from '@/utils/status';
import { styles } from './PaymentsScreen.styles';

type Shortcut = {
  key: string;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
};

export default function PaymentsScreen() {
  const router = useRouter();
  const selectedMethod = useSelectedPaymentMethod();
  const { tenancy, currentBill, transactions, outstanding, loading, error, reload } =
    useRenterBillingState();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const pending = outstanding.some(bill => bill.pending);
  const canPay = Boolean(tenancy?.status === 'Active' && outstanding.length > 0 && !pending && !submitting);
  const total = currentBill?.total ?? 0;
  const recent = transactions.slice(0, 3);

  const pay = async () => {
    if (!tenancy || !canPay) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const count = await submitOutstandingPayments({
        tenancyId: tenancy.id,
        method: selectedMethod.provider,
        outstanding,
      });
      Alert.alert(
        'Payment submitted',
        `${count} payment${count === 1 ? '' : 's'} sent for landlord confirmation. The balance updates once verified.`,
      );
      reload();
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : 'Could not submit your payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const shortcuts: Shortcut[] = [
    {
      key: 'rent',
      label: 'Pay Rent',
      icon: 'wallet-outline',
      onPress: () => (canPay ? void pay() : router.push(routes.renterBills)),
    },
    {
      key: 'shared',
      label: 'Shared Expenses',
      icon: 'people-outline',
      onPress: () => router.push(routes.renterBills),
    },
    {
      key: 'methods',
      label: 'Payment Methods',
      icon: 'card-outline',
      onPress: () => router.push(routes.renterPaymentMethods),
    },
    {
      key: 'receipts',
      label: 'Receipts',
      icon: 'receipt-outline',
      onPress: () => router.push(routes.renterHistory),
    },
  ];

  return (
    <RenterScreen
      active="payments"
      title="Payments"
      subtitle="Clear bills. Easy payments. Every receipt."
    >
      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.stateText}>Loading your bill…</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>Couldn&apos;t load payments</Text>
          <Text style={styles.stateText}>{error}</Text>
          <View style={styles.stateAction}>
            <OutlineButton label="Try again" icon="refresh-outline" onPress={reload} />
          </View>
        </View>
      ) : tenancy?.status === 'Reserved' ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Reserved</Text>
          <Text style={styles.emptyText}>Payments for this booking begin after confirmed move-in.</Text>
        </View>
      ) : !tenancy ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="card-outline" size={26} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No payments yet</Text>
          <Text style={styles.emptyText}>
            You&apos;ll see your bills and payment options here after confirmed move-in.
          </Text>
          <View style={styles.emptyAction}>
            <OutlineButton
              label="Browse rooms"
              icon="search-outline"
              onPress={() => router.push(routes.renterRecommended)}
            />
          </View>
        </View>
      ) : (
        <>
          <LinearGradient
            colors={['#BF7E46', '#9A5E30', '#4A3425']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.balanceCard}
          >
            <Ionicons
              name="home"
              size={150}
              color="rgba(255, 253, 249, 0.08)"
              style={styles.watermark}
            />

            <View style={styles.balanceHead}>
              <Text style={styles.balanceLabel}>Total Balance</Text>
              <StatusBadge
                text={currentBill?.status ?? 'Paid'}
                variant={statusVariant(currentBill?.status ?? 'Paid')}
                dot
              />
            </View>

            <Text style={styles.balanceAmount}>{formatPeso(total)}</Text>

            <View style={styles.dueRow}>
              <Ionicons name="time-outline" size={14} color="rgba(255, 253, 249, 0.82)" />
              <Text style={styles.dueText}>
                {currentBill?.nextDueLabel ?? 'Nothing due right now'}
              </Text>
            </View>

            {canPay ? (
              <Pressable
                onPress={() => void pay()}
                disabled={submitting}
                accessibilityRole="button"
                accessibilityLabel={`Pay now ${formatPeso(total)}`}
                style={({ pressed }) => [styles.payPill, pressed && styles.payPillPressed]}
              >
                <Text style={styles.payPillText}>
                  {submitting ? 'Submitting…' : 'Pay Now'}
                </Text>
                <Ionicons name="arrow-forward" size={16} color={colors.primary} />
              </Pressable>
            ) : (
              <View style={styles.settledPill}>
                <Ionicons name={outstanding.length ? 'time-outline' : 'checkmark-circle'} size={16} color="rgba(255, 253, 249, 0.9)" />
                <Text style={styles.settledText}>{submitting ? 'Submitting…' : pending ? 'Awaiting landlord confirmation' : outstanding.length ? 'Balance due' : 'All settled'}</Text>
              </View>
            )}
          </LinearGradient>

          {submitError ? <Text style={styles.submitError}>{submitError}</Text> : null}

          <View style={styles.shortcutsRow}>
            {shortcuts.map((shortcut) => (
              <Pressable
                key={shortcut.key}
                onPress={shortcut.onPress}
                accessibilityRole="button"
                accessibilityLabel={shortcut.label}
                style={({ pressed }) => [
                  styles.shortcutCard,
                  pressed && styles.shortcutPressed,
                ]}
              >
                <View style={styles.shortcutIcon}>
                  <Ionicons name={shortcut.icon} size={19} color={colors.primary} />
                </View>
                <Text style={styles.shortcutLabel} numberOfLines={2}>
                  {shortcut.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.historySection}>
            <View style={styles.historyHead}>
              <Text style={styles.historyTitle}>Recent Transactions</Text>
              <Pressable
                onPress={() => router.push(routes.renterHistory)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="See all transactions"
                style={({ pressed }) => [styles.seeAll, pressed && styles.seeAllPressed]}
              >
                <Text style={styles.seeAllText}>See All</Text>
                <Ionicons name="arrow-forward" size={13} color={colors.primary} />
              </Pressable>
            </View>

            {recent.length > 0 ? (
              <View style={styles.table}>
                <View style={styles.tableHead}>
                  <Text style={[styles.th, styles.colDate]}>Date</Text>
                  <Text style={[styles.th, styles.colDesc]}>Description</Text>
                  <Text style={[styles.th, styles.colType]}>Type</Text>
                  <Text style={[styles.th, styles.colAmount, styles.alignRight]}>
                    Amount
                  </Text>
                </View>

                {recent.map((transaction) => (
                  <Pressable
                    key={transaction.id}
                    onPress={() => router.push(routes.renterReceipt(transaction.id))}
                    accessibilityRole="button"
                    accessibilityLabel={`View receipt for ${transaction.period}`}
                    style={({ pressed }) => [styles.tr, pressed && styles.trPressed]}
                  >
                    <Text style={[styles.td, styles.colDate]} numberOfLines={1}>
                      {transaction.period}
                    </Text>
                    <Text style={[styles.td, styles.colDesc]} numberOfLines={1}>
                      {transaction.breakdown}
                    </Text>
                    <Text style={[styles.td, styles.colType]} numberOfLines={1}>
                      {transaction.method}
                    </Text>
                    <Text style={[styles.td, styles.colAmount, styles.alignRight]}>
                      {formatPeso(transaction.amount)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>No confirmed payments yet.</Text>
            )}
          </View>
        </>
      )}
    </RenterScreen>
  );
}
