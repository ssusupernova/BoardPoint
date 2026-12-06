import { useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { RenterScreen } from '@/components/navigation/RenterScreen/RenterScreen';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import { StatusBadge } from '@/components/renter/StatusBadge/StatusBadge';
import { TransactionRow } from '@/components/renter/payments/TransactionRow/TransactionRow';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { PrimaryButton } from '@/components/ui/PrimaryButton/PrimaryButton';
<<<<<<< HEAD
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import {
  renterBillLines,
  renterCurrentBill,
  renterTransactions,
} from '@/data/mock';
=======
>>>>>>> momay
import { routes } from '@/routes';
import { pushNotification } from '@/services/notifications';
import { useSelectedPaymentMethod } from '@/services/paymentMethods';
<<<<<<< HEAD
import { isVerifiedRenter, useRentalRequestsState } from '@/services/rentalRequests';
=======
import { submitOutstandingPayments, useRenterBillingState } from '@/services/renterBilling';
>>>>>>> momay
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { statusVariant } from '@/utils/status';
import { styles } from './PaymentsScreen.styles';

export default function PaymentsScreen() {
  const router = useRouter();
  const selectedMethod = useSelectedPaymentMethod();
<<<<<<< HEAD
  const { requests, ready } = useRentalRequestsState();
  const recent = renterTransactions.slice(0, 3);
  const verified = ready ? isVerifiedRenter(requests) : false;
=======
  const { tenancy, currentBill, lines, transactions, outstanding, loading, error, reload } =
    useRenterBillingState();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const recent = transactions.slice(0, 3);

  const canPay = Boolean(tenancy && outstanding.length > 0 && !submitting);

  const pay = async () => {
    if (!tenancy || outstanding.length === 0) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const count = await submitOutstandingPayments({
        tenancyId: tenancy.id,
        method: selectedMethod.provider,
        outstanding,
      });
      try {
        await pushNotification({
          category: 'bills',
          title: 'Payment submitted',
          description: `${count} payment${count === 1 ? '' : 's'} sent for landlord confirmation.`,
          statusLabel: 'Pending',
        });
      } catch {
        // Notification is best-effort.
      }
      Alert.alert(
        'Payment submitted',
        'Your landlord will confirm the payment. The balance updates once it is verified.',
      );
      reload();
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : 'Could not submit your payment.');
    } finally {
      setSubmitting(false);
    }
  };
>>>>>>> momay

  return (
    <RenterScreen
      active="payments"
      title="Payments"
      subtitle="Clear bills. Easy payments. Every receipt."
    >
<<<<<<< HEAD
      {!verified ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="card-outline" size={26} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No payments yet</Text>
          <Text style={styles.emptyText}>
            You&apos;ll see your bills and payment options here once your rental
            request is accepted.
          </Text>
          <View style={styles.emptyAction}>
            <OutlineButton
              label="Browse rooms"
              icon="search-outline"
              onPress={() => router.push(routes.renterRecommended)}
            />
=======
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
>>>>>>> momay
          </View>
        </View>
      ) : (
        <>
          <View style={styles.billCard}>
            <View style={styles.billHead}>
<<<<<<< HEAD
              <Text style={styles.billPeriod}>{renterCurrentBill.periodLabel}</Text>
              <StatusBadge
                text={renterCurrentBill.status}
                variant={statusVariant(renterCurrentBill.status)}
                dot
              />
            </View>
            <Text style={styles.billTotal}>{formatPeso(renterCurrentBill.total)}</Text>
            <Text style={styles.billNote}>{renterCurrentBill.note}</Text>
            <View style={styles.dueRow}>
              <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.dueText}>{renterCurrentBill.nextDueLabel}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="Bill breakdown"
              actionLabel="Invoice"
              onAction={() => router.push(routes.renterBills)}
            />
            <View style={styles.panel}>
              {renterBillLines.map((line) => (
                <View key={line.id} style={styles.billRow}>
                  <View style={styles.billCopy}>
                    <Text style={styles.billLabel}>{line.label}</Text>
                    <Text style={styles.billMeta}>{line.meta}</Text>
                  </View>
                  <Text style={styles.billAmount}>{formatPeso(line.amount)}</Text>
                </View>
              ))}

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total to pay</Text>
                <Text style={styles.totalAmount}>{formatPeso(renterCurrentBill.total)}</Text>
              </View>

              <Text style={styles.footnote}>No late fees or additional charges.</Text>
=======
              <Text style={styles.billPeriod}>
                {currentBill?.periodLabel ?? 'All settled'}
              </Text>
              <StatusBadge
                text={currentBill?.status ?? 'Paid'}
                variant={statusVariant(currentBill?.status ?? 'Paid')}
                dot
              />
            </View>
            <Text style={styles.billTotal}>{formatPeso(currentBill?.total ?? 0)}</Text>
            <Text style={styles.billNote}>
              {currentBill?.note ?? 'No outstanding rent or bills right now.'}
            </Text>
            <View style={styles.dueRow}>
              <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.dueText}>
                {currentBill?.nextDueLabel ?? 'Nothing due'}
              </Text>
            </View>
          </View>

          {lines.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Bill breakdown"
                actionLabel="Invoice"
                onAction={() => router.push(routes.renterBills)}
              />
              <View style={styles.panel}>
                {lines.map((line) => (
                  <View key={line.id} style={styles.billRow}>
                    <View style={styles.billCopy}>
                      <Text style={styles.billLabel}>{line.label}</Text>
                      <Text style={styles.billMeta}>{line.meta}</Text>
                    </View>
                    <Text style={styles.billAmount}>{formatPeso(line.amount)}</Text>
                  </View>
                ))}

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total to pay</Text>
                  <Text style={styles.totalAmount}>
                    {formatPeso(currentBill?.total ?? 0)}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionHeader
              title="Payment method"
              actionLabel="Change"
              onAction={() => router.push(routes.renterPaymentMethods)}
            />
            <View style={styles.panel}>
              <View style={styles.methodRow}>
                <View style={styles.methodIcon}>
                  <Ionicons
                    name={selectedMethod.icon as ComponentProps<typeof Ionicons>['name']}
                    size={19}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.methodCopy}>
                  <Text style={styles.methodProvider}>{selectedMethod.provider}</Text>
                  <Text style={styles.methodAccount}>{selectedMethod.accountLabel}</Text>
                </View>
                <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
              </View>

              {submitError ? <Text style={styles.submitError}>{submitError}</Text> : null}

              {canPay ? (
                <View style={styles.payAction}>
                  <PrimaryButton
                    label={
                      submitting
                        ? 'Submitting…'
                        : `Pay ${formatPeso(currentBill?.total ?? 0)} with ${selectedMethod.provider}`
                    }
                    icon="card"
                    onPress={() => void pay()}
                    disabled={submitting}
                    accessibilityLabel={`Submit payment of ${formatPeso(currentBill?.total ?? 0)}`}
                  />
                </View>
              ) : !submitting ? (
                <Text style={styles.methodNote}>You have no outstanding bills to pay.</Text>
              ) : null}

              <Text style={styles.methodNote}>
                Payments are verified by your landlord before a receipt is issued.
              </Text>
>>>>>>> momay
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader
<<<<<<< HEAD
              title="Payment method"
              actionLabel="Change"
              onAction={() => router.push(routes.renterPaymentMethods)}
            />
            <View style={styles.panel}>
              <View style={styles.methodRow}>
                <View style={styles.methodIcon}>
                  <Ionicons
                    name={selectedMethod.icon as ComponentProps<typeof Ionicons>['name']}
                    size={19}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.methodCopy}>
                  <Text style={styles.methodProvider}>{selectedMethod.provider}</Text>
                  <Text style={styles.methodAccount}>{selectedMethod.accountLabel}</Text>
                </View>
                <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
              </View>

              <View style={styles.payAction}>
                <PrimaryButton
                  label={`Pay ${formatPeso(renterCurrentBill.total)} with ${selectedMethod.provider}`}
                  icon="card"
                  onPress={() => router.push(routes.renterBills)}
                  accessibilityLabel={`Review and pay ${formatPeso(renterCurrentBill.total)}`}
                />
              </View>

              <Text style={styles.methodNote}>
                Pay both bills together. A receipt will be saved after your
                payment is confirmed.
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="Transaction history"
              actionLabel="View all"
              onAction={() => router.push(routes.renterHistory)}
            />
            <View style={styles.historyList}>
              {recent.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  onPress={() => router.push(routes.renterReceipt(transaction.id))}
                />
              ))}
            </View>
            <Text style={styles.historyFootnote}>
              Showing your {recent.length} most recent payments
            </Text>
=======
              title="Transaction history"
              actionLabel="View all"
              onAction={() => router.push(routes.renterHistory)}
            />
            {recent.length > 0 ? (
              <View style={styles.historyList}>
                {recent.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    onPress={() => router.push(routes.renterReceipt(transaction.id))}
                  />
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>No confirmed payments yet.</Text>
            )}
>>>>>>> momay
          </View>
        </>
      )}
    </RenterScreen>
  );
}
