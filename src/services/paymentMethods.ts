/**
 * BoardPoint payment-method selection.
 *
 * Only the renter's chosen provider is stored (`renter_payment_methods`). The
 * provider list is static configuration — no account numbers, card details, or
 * balances are stored on the device or in the database.
 */

import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from '@/backend/config/supabase';
import type { PaymentMethod } from '@/data/types';
import { getAuthState, onAccountChange, useAuthSession } from '@/services/auth';
import { storageGet, storageSet } from '@/services/storage';

const STORAGE_KEY = 'payments.method';

export const paymentMethodOptions: PaymentMethod[] = [
  {
    id: 'pm-gcash',
    provider: 'GCash',
    accountLabel: 'Pay with your GCash wallet',
    icon: 'phone-portrait-outline',
  },
  {
    id: 'pm-bank',
    provider: 'Bank transfer',
    accountLabel: 'Send from your bank app',
    icon: 'business-outline',
  },
  {
    id: 'pm-cash',
    provider: 'Cash to landlord',
    accountLabel: 'Hand over in person and get a receipt',
    icon: 'cash-outline',
  },
];

let selectedId = paymentMethodOptions[0].id;
let hydratedFor: string | null = null;
const listeners = new Set<() => void>();
let revision = 0;
onAccountChange(() => {
  revision++;
  hydratedFor = null;
  setSelectedId(paymentMethodOptions[0].id);
});

function emit(): void {
  for (const listener of listeners) listener();
}

function setSelectedId(next: string): void {
  selectedId = next;
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): string {
  return selectedId;
}

function isKnownMethod(id: string | null | undefined): id is string {
  return Boolean(id) && paymentMethodOptions.some((method) => method.id === id);
}

export function useSelectedPaymentMethodId(): string {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const { session } = useAuthSession();

  useEffect(() => {
    void hydrate(session?.user.id ?? null);
  }, [session?.user.id]);

  return snapshot;
}

export function useSelectedPaymentMethod(): PaymentMethod {
  const id = useSelectedPaymentMethodId();
  return paymentMethodOptions.find((method) => method.id === id) ?? paymentMethodOptions[0];
}

async function hydrate(userId: string | null): Promise<void> {
  if (!userId || hydratedFor === userId) return;
  hydratedFor = userId;
  const ticket = ++revision;
  const { data, error } = await supabase
    .from('renter_payment_methods')
    .select('selected_method_id')
    .eq('renter_id', userId)
    .maybeSingle();
  if (ticket !== revision) return;
  if (!error && data && isKnownMethod(data.selected_method_id)) {
    setSelectedId(data.selected_method_id);
    return;
  }
  const stored = await storageGet(`${STORAGE_KEY}.${userId}`);
  if (ticket === revision && isKnownMethod(stored)) setSelectedId(stored);
}

export async function selectPaymentMethod(id: string): Promise<void> {
  if (!isKnownMethod(id)) return;
  const userId = getAuthState().session?.user.id;
  if (!userId) throw new Error('Sign in to save a payment method.');
  const ticket = ++revision;
  const { error } = await supabase
    .from('renter_payment_methods')
    .upsert(
      {
        renter_id: userId,
        selected_method_id: id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'renter_id' },
    );
  if (error) throw new Error(error.message || 'Could not save your payment method.');
  if (ticket !== revision) return;
  setSelectedId(id);
  await storageSet(`${STORAGE_KEY}.${userId}`, id).catch(() => undefined);
}
