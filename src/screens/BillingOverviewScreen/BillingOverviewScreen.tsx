import { useMemo, useState } from 'react';
import { tabClearance } from '@/components/navigation/FloatingBottomNavigation/FloatingBottomNavigation.styles';
import { fonts } from '@/theme';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BillingPeriodFilter, type BillingPeriodSelection } from '@/components/common/BillingPeriodFilter/BillingPeriodFilter';
import { CompactSelectField } from '@/components/common/CompactSelectField/CompactSelectField';
import { propertyFormStyles as form } from '@/components/landlord/property/propertyFormStyles';
import { landlordExpenseDetails, landlordPaymentDetails, landlordStatementsFor, routes } from '@/routes';
import {
  billStatus,
  outstandingOfBill,
  paidAmountOfBill,
  useLandlordData,
  useLandlordDataError,
  retryLandlordWorkspace,
  useLandlordDataReady,
} from '@/services/landlordData';
import { formatPeso } from '@/utils/currency';
import { formatShortDate, manilaDate, toISODate } from '@/utils/date';
import { Alert } from '@/utils/alert';
import { recordPayment, type PaymentEntry } from '@/services/landlordData';
import { billStyles } from '../../styles/landlord/bills.styles';
import { paymentStyles as pay } from '../../styles/landlord/payments.styles';
import { LANDLORD_THEME, styles } from '../../styles/landlord/styles';

type FinanceTab = 'bills' | 'transactions' | 'expenses';
type BillStatusFilter = 'all' | 'Paid' | 'Due' | 'Overdue' | 'Upcoming';

const TABS: { key: FinanceTab; label: string }[] = [
  { key: 'bills', label: 'Bills' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'expenses', label: 'Expenses' },
];

const BILL_STATUS_OPTIONS: { label: string; value: BillStatusFilter }[] = [
  { label: 'All statuses', value: 'all' },
  { label: 'Due', value: 'Due' },
  { label: 'Overdue', value: 'Overdue' },
  { label: 'Upcoming', value: 'Upcoming' },
  { label: 'Paid', value: 'Paid' },
];

type PeriodBounds = { start: string; end: string } | null;

const dateWithin = (iso: string | null | undefined, bounds: PeriodBounds) => {
  if (!bounds) return true;
  if (!iso) return false;
  const key = iso.slice(0, 10);
  return key >= bounds.start && key <= bounds.end;
};

/**
 * Records-focused Landlord Finances screen (Bills, Transactions, and Shared
 * Expenses) with compact dropdown filters and no summary statistics cards.
 */
export default function BillingOverviewScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const data = useLandlordData();
  const dataError = useLandlordDataError(true, 'rent');
  const ready = useLandlordDataReady('rent');
  const expenseError = useLandlordDataError(true);
  const expensesReady = useLandlordDataReady();

  const [activeTab, setActiveTab] = useState<FinanceTab>('bills');
  const [propertyId, setPropertyId] = useState<string>('all');
  const [periodFilter, setPeriodFilter] = useState<BillingPeriodSelection>({ kind: 'all' });
  const [statusFilter, setStatusFilter] = useState<BillStatusFilter>('all');
  const [reviewing,setReviewing] = useState(false);
  const tenantMap = useMemo(() => new Map(data.tenants.map(t => [t.id, t])), [data.tenants]);
  const confirmReceipt = (payment: PaymentEntry) => {
    Alert.alert('Confirm receipt?', `Confirm only after receiving ${formatPeso(payment.amount)} from ${tenantMap.get(payment.tenantId)?.fullName ?? 'this renter'}.`, [
      {text:'Cancel',style:'cancel'},
      {text:'Confirm receipt', onPress:() => {
        setReviewing(true);
        void recordPayment({...payment,paidAt:manilaDate()},payment.id)
          .catch(error => Alert.alert('Payment not confirmed',error.message))
          .finally(() => setReviewing(false));
      }},
    ]);
  };

  const periodBounds = useMemo(() => {
    if (periodFilter.kind === 'month') {
      return {
        start: toISODate(new Date(periodFilter.year, periodFilter.month, 1)),
        end: toISODate(new Date(periodFilter.year, periodFilter.month + 1, 0)),
      };
    }
    if (periodFilter.kind === 'range') {
      return { start: periodFilter.start, end: periodFilter.end };
    }
    return null;
  }, [periodFilter]);

  const propertyMap = useMemo(
    () => new Map(data.properties.map((p) => [p.id, p])),
    [data.properties],
  );

  const filteredBills = useMemo(() => {
    return data.bills
      .filter((bill) => {
        if (propertyId !== 'all' && bill.propertyId !== propertyId) return false;
        if (periodBounds && ((bill.periodEnd ?? bill.dueDate) < periodBounds.start ||
          (bill.periodStart ?? bill.dueDate) > periodBounds.end)) return false;
        const st = billStatus(bill);
        if (statusFilter !== 'all' && st !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  }, [data.bills, propertyId, periodBounds, statusFilter]);

  const filteredPayments = useMemo(() => {
    return [...data.pendingPayments.map(p=>({...p,pending:true})), ...data.payments.map(p=>({...p,pending:false}))]
      .filter((payment) => {
        if (propertyId !== 'all' && payment.propertyId !== propertyId) return false;
        if (periodBounds && !dateWithin(payment.paidAt, periodBounds)) return false;
        return true;
      })
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  }, [data.pendingPayments, data.payments, propertyId, periodBounds]);

  const filteredExpenses = useMemo(() => {
    return data.sharedExpenses
      .filter((exp) => {
        if (propertyId !== 'all' && exp.propertyId !== propertyId) return false;
        if (periodBounds) {
          const start = exp.periodStart.slice(0, 10);
          const end = (exp.periodEnd || exp.periodStart).slice(0, 10);
          if (end < periodBounds.start || start > periodBounds.end) return false;
        }
        return true;
      })
      .sort((a, b) => b.billDate.localeCompare(a.billDate));
  }, [data.sharedExpenses, propertyId, periodBounds]);

  if (!ready) return <View style={styles.root}>
    <Text style={{ padding: 32, marginTop: insets.top }}>{dataError || 'Loading finances…'}</Text>
    {dataError && <Pressable accessibilityRole="button" style={form.secondaryButton} onPress={() => void retryLandlordWorkspace(true)}><Text>Retry</Text></Pressable>}
  </View>;
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 16,
            paddingBottom: tabClearance(insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          <View style={billStyles.headerRow}>
            <View style={styles.logoIconContainer}>
              <Ionicons name="wallet" size={21} color={LANDLORD_THEME.onPrimary} />
            </View>
            <View style={billStyles.headerTextCol}>
              <Text style={styles.brandTitle}>Finances</Text>
              <Text style={styles.brandSubtitle}>BILLS, TRANSACTIONS &amp; EXPENSES</Text>
            </View>
          </View>


          {/* Tabs */}
          <View
            style={{
              flexDirection: 'row',
              gap: 8,
              marginTop: 14,
              backgroundColor: LANDLORD_THEME.surface,
              padding: 4,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: LANDLORD_THEME.border,
            }}
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={{
                    flex: 1,
                    minHeight: 38,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: active ? LANDLORD_THEME.primary : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontFamily: fonts.semibold,
                      color: active ? LANDLORD_THEME.onPrimary : LANDLORD_THEME.textSecondary,
                    }}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Compact dropdown filters */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
            <CompactSelectField
              label="Property"
              value={propertyId}
              options={[
                { label: 'All properties', value: 'all' },
                ...data.properties.map((p) => ({ label: p.name, value: p.id })),
              ]}
              onSelect={setPropertyId}
            />
            <View style={{ flexGrow: 1, flexBasis: periodFilter.kind==='range' ? '100%' : '47%', minWidth: 150 }}>
              <BillingPeriodFilter value={periodFilter} onChange={setPeriodFilter} />
            </View>
            {activeTab === 'bills' ? (
              <CompactSelectField
                label="Bill status"
                value={statusFilter}
                options={BILL_STATUS_OPTIONS}
                onSelect={(value) => setStatusFilter(value as BillStatusFilter)}
              />
            ) : null}
          </View>

          {/* Bills Tab */}
          {activeTab === 'bills' ? (
            <>
              <View style={pay.sectionCard}>
                <View style={pay.sectionHead}>
                  <Text style={pay.sectionTitle}>Rental bills</Text>
                </View>
                {filteredBills.length === 0 ? (
                  <Text style={pay.sectionEmpty}>
                    {dataError ? 'Bills could not be loaded.' : 'No rental bills in this view.'}
                  </Text>
                ) : (
                  filteredBills.map((bill) => {
                    const tenant = tenantMap.get(bill.tenantId);
                    const property = propertyMap.get(bill.propertyId);
                    const room = property?.rooms.find((r) => r.id === bill.roomId);
                    const paid = paidAmountOfBill(data, bill.id);
                    const remaining = outstandingOfBill(bill, paid);
                    const status = billStatus(bill);
                    return (
                      <Pressable
                        key={bill.id}
                        onPress={() => router.push(landlordPaymentDetails(bill.id))}
                        style={({ pressed }) => [pay.dueRow, pressed && pay.dueRowPressed]}
                        accessibilityRole="button"
                      >
                        <View style={pay.rowLeft}>
                          <Text style={pay.dueName} numberOfLines={1}>
                            {tenant?.fullName ?? 'Tenant'}
                          </Text>
                          <Text style={pay.dueMeta}>
                            {[property?.name, room?.label, bill.period].filter(Boolean).join(' · ')}
                          </Text>
                          <Text style={pay.dueMeta}>{bill.note || 'Monthly rent'} · {formatPeso(bill.amount)}</Text>
                          <Text style={pay.dueMeta}>Paid {formatPeso(paid)}</Text>
                        </View>
                        <View style={pay.dueRight}>
                          <Text style={pay.dueAmount}>
                            {formatPeso(remaining)} left
                          </Text>
                          <Text style={pay.dueDate}>
                            {status} · Due {formatShortDate(bill.dueDate)}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </View>

              <View style={pay.actionStack}>
                <Pressable
                  onPress={() => router.push(routes.landlordPaymentNew)}
                  style={({ pressed }) => [form.primaryButton, pressed && form.primaryButtonPressed]}
                  accessibilityRole="button"
                >
                  <Ionicons name="add-circle-outline" size={18} color={LANDLORD_THEME.onPrimary} />
                  <Text style={form.primaryButtonText}>Record payment</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push(landlordStatementsFor(propertyId === 'all' ? undefined : propertyId))}
                  style={({ pressed }) => [form.secondaryButton, pressed && form.secondaryButtonPressed]}
                  accessibilityRole="button"
                >
                  <Ionicons name="document-text-outline" size={18} color={LANDLORD_THEME.primaryDark} />
                  <Text style={form.secondaryButtonText}>Create Bill</Text>
                </Pressable>
              </View>
            </>
          ) : null}

          {/* Transactions Tab */}
          {activeTab === 'transactions' ? (
            <>
              <View style={pay.sectionCard}>
                <View style={pay.sectionHead}>
                  <Text style={pay.sectionTitle}>Recorded payments</Text>
                  <Pressable
                    onPress={() => router.push(routes.landlordPayments)}
                    accessibilityRole="button"
                  >
                    <Text style={pay.sectionLink}>All records</Text>
                  </Pressable>
                </View>
                {filteredPayments.length === 0 ? (
                  <Text style={pay.sectionEmpty}>
                    {dataError
                      ? 'Payments could not be loaded.'
                      : 'No payments recorded in this view yet.'}
                  </Text>
                ) : (
                  filteredPayments.map((payment) => {
                    const tenant = tenantMap.get(payment.tenantId);
                    const property = propertyMap.get(payment.propertyId);
                    const room = property?.rooms.find((r) => r.id === payment.roomId);
                    return (
                      <Pressable
                        key={payment.id}
                        disabled={!payment.billId || reviewing}
                        onPress={() => payment.pending ? confirmReceipt(payment) : router.push(landlordPaymentDetails(payment.billId))}
                        style={({ pressed }) => [pay.recentRow, pressed && pay.dueRowPressed]}
                        accessibilityRole="button"
                      >
                        <View style={pay.rowLeft}>
                          <Text style={pay.dueName} numberOfLines={1}>
                            {tenant?.fullName ?? 'Tenant'}
                          </Text>
                          <Text style={pay.dueMeta} numberOfLines={1}>
                            {[property?.name, room?.label, payment.reference].filter(Boolean).join(' · ')}
                          </Text>
                        </View>
                        <View style={pay.dueRight}>
                          <Text style={pay.recentAmount}>{payment.pending ? '' : '+'}{formatPeso(payment.amount)}</Text>
                          <Text style={pay.recentMeta}>
                            {formatShortDate(payment.paidAt)} · {payment.method}
                          </Text>
                          <Text style={pay.recentMeta}>{payment.pending ? 'Pending · Review' : 'Confirmed'}</Text>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </View>

              <View style={pay.actionStack}>
                <Pressable
                  onPress={() => router.push(routes.landlordPaymentNew)}
                  style={({ pressed }) => [form.primaryButton, pressed && form.primaryButtonPressed]}
                  accessibilityRole="button"
                >
                  <Ionicons name="add-circle-outline" size={18} color={LANDLORD_THEME.onPrimary} />
                  <Text style={form.primaryButtonText}>Record payment</Text>
                </Pressable>
              </View>
            </>
          ) : null}

          {/* Shared Expenses Tab */}
          {activeTab === 'expenses' && !expensesReady ? <View style={pay.sectionCard}>
            <Text>{expenseError || 'Loading expenses…'}</Text>
            {expenseError && <Pressable accessibilityRole="button" style={form.secondaryButton} onPress={() => void retryLandlordWorkspace(true)}><Text>Retry</Text></Pressable>}
          </View> : activeTab === 'expenses' ? (
            <>
              <View style={pay.sectionCard}>
                <View style={pay.sectionHead}>
                  <Text style={pay.sectionTitle}>Shared expenses</Text>
                  <Pressable
                    onPress={() => router.push(routes.landlordExpenses)}
                    accessibilityRole="button"
                  >
                    <Text style={pay.sectionLink}>Manage</Text>
                  </Pressable>
                </View>
                {filteredExpenses.length === 0 ? (
                  <Text style={pay.sectionEmpty}>
                    {dataError
                      ? 'Shared expenses could not be loaded.'
                      : 'No shared expenses recorded in this view.'}
                  </Text>
                ) : (
                  filteredExpenses.map((expense) => {
                    const property = propertyMap.get(expense.propertyId);
                    return (
                      <Pressable
                        key={expense.id}
                        onPress={() => router.push(landlordExpenseDetails(expense.id))}
                        style={({ pressed }) => [pay.dueRow, pressed && pay.dueRowPressed]}
                        accessibilityRole="button"
                      >
                        <View style={pay.rowLeft}>
                          <Text style={pay.dueName} numberOfLines={1}>
                            {expense.category}
                          </Text>
                          <Text style={pay.dueMeta} numberOfLines={1}>
                            {[property?.name, expense.description || `${expense.allocations.length} allocations`]
                              .filter(Boolean)
                              .join(' · ')}
                          </Text>
                        </View>
                        <View style={pay.dueRight}>
                          <Text style={pay.dueAmount}>{formatPeso(expense.amount)}</Text>
                          <Text style={pay.dueDate}>Due {formatShortDate(expense.dueDate)}</Text>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </View>

              <View style={pay.actionStack}>
                <Pressable
                  onPress={() => router.push(routes.landlordExpenseNew)}
                  style={({ pressed }) => [form.primaryButton, pressed && form.primaryButtonPressed]}
                  accessibilityRole="button"
                >
                  <Ionicons name="add-circle-outline" size={18} color={LANDLORD_THEME.onPrimary} />
                  <Text style={form.primaryButtonText}>Add shared expense</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push(routes.landlordStatements)}
                  style={({ pressed }) => [form.secondaryButton, pressed && form.secondaryButtonPressed]}
                  accessibilityRole="button"
                >
                  <Ionicons name="document-text-outline" size={18} color={LANDLORD_THEME.primaryDark} />
                  <Text style={form.secondaryButtonText}>View statements</Text>
                </Pressable>
              </View>
            </>
          ) : null}

          <Text style={pay.disclaimer}>
            BoardPoint records rent bills, shared expenses, and payments for your bookkeeping — it does not process online money transfers.
          </Text>
        </View>
      </ScrollView>

    </View>
  );
}
