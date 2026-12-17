import { useState, type ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { paymentMethodOptions, selectPaymentMethod, useSelectedPaymentMethodId } from '@/services/paymentMethods';
import { colors } from '@/theme';
import { styles } from './PaymentMethodsScreen.styles';
import { goBackOr } from '@/utils/navigation';
import { routes } from '@/routes';

/** Selector for the renter's preferred payment method. */
export default function PaymentMethodsScreen() {
  const selectedId = useSelectedPaymentMethodId();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const choose = async (id: string) => {
    if (saving) return;
    setSaving(true);
    setError('');
    try { await selectPaymentMethod(id); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Payment method not saved.'); }
    finally { setSaving(false); }
  };

  return (
    <ScreenContainer>
      <PageHeader
        title="Payment methods"
        subtitle="Choose how you settle your bills"
        onBack={() => goBackOr(routes.renterPayments)}
      />

      <View style={styles.list}>
        {paymentMethodOptions.map((method) => {
          const selected = method.id === selectedId;
          return (
            <Pressable
              key={method.id}
              disabled={saving}
              onPress={() => void choose(method.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${method.provider}, ${method.accountLabel}`}
              style={({ pressed }) => [
                styles.row,
                selected && styles.rowSelected,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.iconWrap}>
                <Ionicons
                  name={method.icon as ComponentProps<typeof Ionicons>['name']}
                  size={19}
                  color={colors.primary}
                />
              </View>
              <View style={styles.copy}>
                <Text style={styles.provider}>{method.provider}</Text>
                <Text style={styles.account}>{method.accountLabel}</Text>
              </View>
              <Ionicons
                name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={selected ? colors.primary : colors.textDisabled}
              />
            </Pressable>
          );
        })}
      </View>

      <Text accessibilityLiveRegion="polite" style={styles.note}>{error || (saving ? 'Saving…' : 'Your choice is saved to your account.')}</Text>
    </ScreenContainer>
  );
}
