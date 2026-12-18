import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { routes } from '@/routes';
import { useRenterBillingState } from '@/services/renterBilling';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { goBackOr } from '@/utils/navigation';
import { styles } from './HistoryScreen.styles';

const PAGE_SIZE = 10;

function buildPages(current: number, total: number): number[] {
  if (total <= 6) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set<number>([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result: number[] = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push(-1);
    result.push(page);
  });
  return result;
}

/** Full transaction history with a 4-column table and 10-per-page pagination. */
export default function HistoryScreen() {
  const router = useRouter();
  const { transactions, loading, error, reload } = useRenterBillingState();
  const [page, setPage] = useState(1);

  const total = transactions.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = transactions.slice(start, start + PAGE_SIZE);
  const showingFrom = total === 0 ? 0 : start + 1;
  const showingTo = Math.min(start + PAGE_SIZE, total);

  return (
    <ScreenContainer>
      <PageHeader
        title="Transaction History"
        subtitle="Every settled payment on your account"
        onBack={() => goBackOr(routes.renterPayments)}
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
      ) : total === 0 ? (
        <Text style={styles.missing}>No confirmed payments yet.</Text>
      ) : (
        <>
          <View style={styles.table}>
            <View style={styles.tableHead}>
              <Text style={[styles.th, styles.colDate]}>Date</Text>
              <Text style={[styles.th, styles.colDesc]}>Description</Text>
              <Text style={[styles.th, styles.colType]}>Type</Text>
              <Text style={[styles.th, styles.colAmount, styles.alignRight]}>Amount</Text>
            </View>

            {pageItems.map((transaction) => (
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

          <Text style={styles.summary}>
            Showing {showingFrom}–{showingTo} of {total} transactions
          </Text>

          {totalPages > 1 ? (
            <View style={styles.pagination}>
              <Pressable
                onPress={() => setPage((value) => Math.max(1, value - 1))}
                disabled={currentPage === 1}
                accessibilityRole="button"
                accessibilityLabel="Previous page"
                style={({ pressed }) => [
                  styles.pageArrow,
                  currentPage === 1 && styles.pageDisabled,
                  pressed && currentPage !== 1 && styles.pagePressed,
                ]}
              >
                <Ionicons
                  name="chevron-back"
                  size={16}
                  color={currentPage === 1 ? colors.textSecondary : colors.primary}
                />
              </Pressable>

              {buildPages(currentPage, totalPages).map((item, index) =>
                item === -1 ? (
                  <Text key={`gap-${index}`} style={styles.ellipsis}>
                    …
                  </Text>
                ) : (
                  <Pressable
                    key={item}
                    onPress={() => setPage(item)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: item === currentPage }}
                    accessibilityLabel={`Page ${item}`}
                    style={({ pressed }) => [
                      styles.pageNumber,
                      item === currentPage && styles.pageNumberActive,
                      pressed && styles.pagePressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pageNumberText,
                        item === currentPage && styles.pageNumberTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                ),
              )}

              <Pressable
                onPress={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={currentPage === totalPages}
                accessibilityRole="button"
                accessibilityLabel="Next page"
                style={({ pressed }) => [
                  styles.pageArrow,
                  currentPage === totalPages && styles.pageDisabled,
                  pressed && currentPage !== totalPages && styles.pagePressed,
                ]}
              >
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={currentPage === totalPages ? colors.textSecondary : colors.primary}
                />
              </Pressable>
            </View>
          ) : null}
        </>
      )}
    </ScreenContainer>
  );
}
