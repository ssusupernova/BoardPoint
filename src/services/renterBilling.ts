import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { databaseNumber as numberValue, parseMoney } from '@/utils/numeric';
import { supabase } from '@/backend/config/supabase';
import type {
  BillLine,
  CurrentBill,
  PaymentOverview,
  PaymentRecord,
  PaymentTransaction,
  Reminder,
  Tenancy,
} from '@/data/types';
import { useAuthSession } from '@/services/auth';
import { listingPhotoPublicUrl } from '@/services/propertyMedia';
import { formatDisplayDate, manilaDate, toISODate } from '@/utils/date';

/**
 * Renter tenancy + billing reads.
 *
 * Everything is derived from the relational tables (`tenancies`, `rent_bills`,
 * `payments`, `shared_expenses`, `expense_allocations`) scoped by the signed-in
 * renter. No totals are fabricated: amounts come from the bills, and a bill is
 * only treated as settled when a confirmed payment covers it.
 */

interface DbTenancyRow {
  occupant_count: number;
  security_deposit?: number | string | null;
  rent_due_day?: number | null;
  id: string;
  landlord_id: string;
  renter_id: string;
  property_id: string;
  room_id: string | null;
  monthly_rent?: number | string | null;
  status: string;
  lease_start?: string | null;
  lease_end?: string | null;
  created_at: string;
}

interface DbPropertyRow {
  id: string;
  name: string | null;
  address: string | null;
  barangay: string | null;
  city: string | null;
  region: string | null;
  photo_paths?: string[] | null;
  cover_photo_path?: string | null;
  photos?: string[] | null;
}

interface DbRoomRow {
  id: string;
  label: string | null;
  photo_paths: string[] | null;
}

interface DbBillRow {
  bill_type: 'rent' | 'utility' | 'other';
  description: string | null;
  id: string;
  tenancy_id: string;
  property_id: string;
  amount: number | string;
  due_date: string;
  billing_period_start?: string | null;
  billing_period_end?: string | null;
  status: string;
  created_at: string;
}

interface DbPaymentRow {
  id: string;
  tenancy_id: string;
  bill_id?: string | null;
  amount: number | string;
  method: string | null;
  reference_number?: string | null;
  status: string;
  paid_at: string | null;
  created_at: string;
}

interface DbAllocationRow {
  id: string;
  expense_id: string;
  tenancy_id: string;
  amount: number | string;
}

interface DbSharedExpenseRow {
  id: string;
  property_id: string;
  category: string;
  description: string;
  total_amount?: number | string | null;
  bill_date?: string | null;
  due_date?: string | null;
}

export interface RenterTenancy extends Tenancy {
  occupantCount: number;
  imageUri?: string;
  photoUris: string[];
  propertyId: string;
  roomId: string | null;
}

export interface RenterBillingSnapshot {
  tenancy: RenterTenancy | null;
  overview: PaymentOverview | null;
  currentBill: CurrentBill | null;
  lines: BillLine[];
  transactions: PaymentTransaction[];
  records: PaymentRecord[];
  reminders: Reminder[];
  outstanding: { billId: string; tenancyId: string; amount: number; dueDate: string; pending: boolean }[];
}

const EMPTY_BILLING: RenterBillingSnapshot = {
  tenancy: null,
  overview: null,
  currentBill: null,
  lines: [],
  transactions: [],
  records: [],
  reminders: [],
  outstanding: [],
};


function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function monthLabel(iso: string | null): string {
  const date = iso ? new Date(`${iso}T00:00:00`) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Current period';
  return date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

function propertyPhotos(property: DbPropertyRow | null | undefined): string[] {
  if (!property) return [];
  const paths = Array.isArray(property.photo_paths)
    ? property.photo_paths
    : Array.isArray(property.photos)
      ? property.photos
      : [];
  const all = property.cover_photo_path ? [property.cover_photo_path, ...paths] : paths;
  return [...new Set(all)]
    .map((photo) => listingPhotoPublicUrl(photo))
    .filter((photo): photo is string => Boolean(photo));
}

function addressOf(property: DbPropertyRow | null | undefined): string {
  if (!property) return '';
  const parts = [property.barangay, property.city, property.region]
    .map((part) => (part ?? '').trim())
    .filter(Boolean);
  return parts.join(', ') || (property.address ?? '').trim();
}

function currentTenancy(rows: DbTenancyRow[]) {
  const today = manilaDate();
  const current = rows.filter(row => !row.lease_end || row.lease_end >= today);
  return current.find(row => row.status === 'active' && row.lease_start && row.lease_start <= today)
    ?? current.filter(row => row.status === 'reserved')
      .sort((a, b) => (a.lease_start ?? '').localeCompare(b.lease_start ?? ''))[0];
}

async function loadTenancyRows(renterId: string, currentOnly = false): Promise<DbTenancyRow[]> {
  const query = supabase
    .from('tenancies')
    .select('*')
    .eq('renter_id', renterId);
  if (currentOnly) query.in('status', ['reserved', 'active']);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw new Error(error.message || 'Could not load your tenancies.');
  return (data ?? []) as DbTenancyRow[];
}

export async function fetchRenterTenancy(renterId: string): Promise<RenterTenancy | null> {
  const row = currentTenancy(await loadTenancyRows(renterId, true));
  if (!row) return null;

  return tenancyFromRow(row);
}

async function tenancyFromRow(row: DbTenancyRow): Promise<RenterTenancy> {
  const [{ data: property, error: propertyError }, { data: room, error: roomError }] = await Promise.all([
    supabase
      .from('properties')
      .select('id, name, address, barangay, city, region, photo_paths, cover_photo_path')
      .eq('id', row.property_id)
      .maybeSingle<DbPropertyRow>(),
    row.room_id
      ? supabase
          .from('rooms')
          .select('id, label, photo_paths')
          .eq('id', row.room_id)
          .maybeSingle<DbRoomRow>()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (propertyError || roomError) throw new Error(propertyError?.message || roomError?.message);

  const roomPhotos = (room?.photo_paths ?? []).map(path => listingPhotoPublicUrl(path))
    .filter((uri): uri is string => Boolean(uri));
  const photoUris = [...new Set([...roomPhotos, ...propertyPhotos(property)])];

  return {
    id: row.id,
    propertyId: row.property_id,
    roomId: row.room_id,
    propertyName: (property?.name ?? 'Listing unavailable').trim(),
    unitLabel: (room?.label ?? 'Room').trim(),
    address: addressOf(property),
    monthlyRent: numberValue(row.monthly_rent),
    leaseStartedAt: row.lease_start ?? '',
    leaseEndsAt: row.lease_end ?? '',
    status: row.status === 'reserved' ? 'Reserved' : 'Active',
    occupantCount: row.occupant_count,
    rentDueDay: row.rent_due_day ?? undefined,
    depositHeld: row.security_deposit == null ? undefined : numberValue(row.security_deposit),
    photoUris,
    imageUri: photoUris[0],
  };
}

export async function fetchRenterBilling(renterId: string): Promise<RenterBillingSnapshot> {
  const tenancies = await loadTenancyRows(renterId);
  if (tenancies.length === 0) return EMPTY_BILLING;

  const current = currentTenancy(tenancies);
  const tenancyRows = tenancies.filter(row => row.status !== 'reserved');
  if (!tenancyRows.length) return { ...EMPTY_BILLING, tenancy: current ? await tenancyFromRow(current) : null };
  const tenancyIds = tenancyRows.map((row) => row.id);
  const currentDay = manilaDate();
  const activeRow = current?.status === 'active' ? current : null;

  const [billsResult, paymentsResult, allocationsResult] = await Promise.all([
    supabase.from('rent_bills').select('*').in('tenancy_id', tenancyIds).order('due_date', { ascending: true }),
    supabase.from('payments').select('*').in('tenancy_id', tenancyIds).order('created_at', { ascending: false }),
    supabase.from('expense_allocations').select('*').in('tenancy_id', tenancyIds),
  ]);

  if (billsResult.error) {
    throw new Error(billsResult.error.message || 'Could not load your bills.');
  }
  if (paymentsResult.error) {
    throw new Error(paymentsResult.error.message || 'Could not load your payments.');
  }
  if (allocationsResult.error) {
    throw new Error(allocationsResult.error.message || 'Could not load your shared expenses.');
  }

  const bills = (billsResult.data ?? []) as DbBillRow[];
  const payments = (paymentsResult.data ?? []) as DbPaymentRow[];
  const allocations = (allocationsResult.data ?? []) as DbAllocationRow[];

  let sharedExpenses: DbSharedExpenseRow[] = [];
  if (allocations.length > 0) {
    const expenseIds = [...new Set(allocations.map((row) => row.expense_id))];
    const { data, error } = await supabase
      .from('shared_expenses')
      .select('*')
      .in('id', expenseIds);
    if (error) throw new Error(error.message || 'Could not load your shared expenses.');
    sharedExpenses = (data ?? []) as DbSharedExpenseRow[];
  }
  const expenseById = new Map(sharedExpenses.map((row) => [row.id, row]));

  const paidByBill = new Map<string, number>();
  for (const payment of payments) {
    const billId = payment.bill_id;
    if (payment.status !== 'confirmed' || !billId) continue;
    paidByBill.set(
      billId,
      roundMoney((paidByBill.get(billId) ?? 0) + numberValue(payment.amount)),
    );
  }

  const openBillRows = bills.filter((bill) => bill.status !== 'cancelled');
  const remainingByBill = new Map<string, number>();
  const pendingIds = new Set(payments.filter(p => p.status === 'pending').map(p => p.bill_id));
  for (const bill of openBillRows) {
    const remaining = roundMoney(numberValue(bill.amount) - (paidByBill.get(bill.id) ?? 0));
    remainingByBill.set(bill.id, Math.max(0, remaining));
  }

  const today = currentDay;
  const outstanding: RenterBillingSnapshot['outstanding'] = [];
  const lines: BillLine[] = [];

  for (const bill of openBillRows) {
    const remaining = remainingByBill.get(bill.id) ?? 0;
    if (remaining <= 0) continue;
    outstanding.push({ tenancyId: bill.tenancy_id, billId: bill.id, amount: remaining, dueDate: bill.due_date, pending: pendingIds.has(bill.id) });
    lines.push({
      id: bill.id,
      label: bill.bill_type === 'rent' ? 'Monthly rent' : bill.description || (bill.bill_type === 'utility' ? 'Utility' : 'Other charge'),
      amount: remaining,
      meta: `${monthLabel(bill.billing_period_start ?? bill.due_date)} · Due ${formatDisplayDate(bill.due_date)}`,
    });
  }

  if (activeRow) {
    for (const allocation of allocations) {
      if (allocation.tenancy_id !== activeRow.id) continue;
      const expense = expenseById.get(allocation.expense_id);
      if (!expense) throw new Error('A shared bill could not be loaded. Refresh your billing details.');
      const expDate = expense.bill_date ?? expense.due_date;
      lines.push({
        id: allocation.id,
        label: expense.category || 'Shared expense',
        amount: numberValue(allocation.amount),
        meta: expDate ? `${monthLabel(expDate)} · Shared at ${formatDisplayDate(expDate)}` : 'Shared expense',
      });
    }
  }

  const totalOutstanding = roundMoney(
    outstanding.reduce((sum, item) => sum + item.amount, 0),
  );
  const earliestDue = outstanding
    .map((item) => item.dueDate)
    .sort((left, right) => left.localeCompare(right))[0] ?? null;
  const status: PaymentOverview['status'] = totalOutstanding <= 0
    ? 'Paid'
    : earliestDue && earliestDue < today
      ? 'Unpaid'
      : earliestDue && earliestDue <= toISODate(new Date(Date.now() + 7 * 86_400_000))
        ? 'Due soon'
        : 'Unpaid';

  const tenancy = current ? await tenancyFromRow(current) : null;

  const billById = new Map(bills.map((bill) => [bill.id, bill]));
  const transactions: PaymentTransaction[] = [];
  const records: PaymentRecord[] = [];

  for (const payment of payments) {
    if (payment.status !== 'confirmed') continue;
    const billId = payment.bill_id;
    const bill = billId ? billById.get(billId) : undefined;
    const period = monthLabel(
      bill?.billing_period_start ?? bill?.due_date ?? payment.created_at,
    );
    const paidDate = manilaDate(payment.paid_at ?? payment.created_at);
    const method = payment.method?.trim() || 'Payment';
    const amount = numberValue(payment.amount);
    transactions.push({
      id: payment.id,
      period,
      amount,
      breakdown: bill ? `Rent for ${period}` : `Payment for ${period}`,
      timestampLabel: formatDisplayDate(paidDate),
      reference:
        payment.reference_number?.trim() || 'No reference recorded',
      method,
      status: 'Paid',
    });
    records.push({
      id: payment.id,
      period,
      amount,
      paidAt: paidDate,
      method,
      status: 'Paid',
    });
  }

  const reminders: Reminder[] = outstanding.slice(0, 4).map((item) => {
    const bill = billById.get(item.billId);
    return {
      id: `bill-${item.billId}`,
      title: 'Rent due',
      detail: `₱${numberValue(item.amount).toLocaleString('en-PH')} · ${monthLabel(
        bill?.billing_period_start ?? item.dueDate,
      )}`,
      date: item.dueDate,
      status: item.dueDate < today ? 'Unpaid' : 'Scheduled',
    };
  });

  const nextDue = outstanding
    .slice()
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate))[0];

  const overview: PaymentOverview | null = totalOutstanding > 0 && earliestDue
    ? {
        period: monthLabel(earliestDue),
        amountDue: totalOutstanding,
        dueDate: earliestDue,
        status,
      }
    : null;

  const currentBill: CurrentBill | null = totalOutstanding > 0 && earliestDue
    ? {
        periodLabel: `${monthLabel(earliestDue)} bills`,
        total: totalOutstanding,
        status,
        note:
          status === 'Unpaid' && earliestDue < today
            ? 'Payment is past its due date'
            : 'Total upcoming balance',
        nextDueLabel: nextDue
          ? `Next due: ${formatDisplayDate(nextDue.dueDate)}`
          : 'No upcoming bills',
      }
    : null;

  return {
    tenancy,
    overview,
    currentBill,
    lines,
    transactions,
    records,
    reminders,
    outstanding,
  };
}

/**
 * Files a pending payment for a bill. The renter can submit the chosen method
 * and amount; only a landlord or admin can confirm it, so status stays pending.
 */
export async function submitRentPayment(input: {
  tenancyId: string;
  billId: string;
  amount: number;
  method: string;
}): Promise<void> {
  if (!(parseMoney(String(input.amount)) > 0)) throw new Error('Invalid amount.');
  const { error } = await supabase.from('payments').insert({
    tenancy_id: input.tenancyId,
    bill_id: input.billId,
    amount: input.amount,
    method: input.method.trim() || null,
    status: 'pending',
  });
  if (error) throw new Error(error.message || 'Could not submit your payment.');
}

/**
 * Files a pending payment for every outstanding bill. The landlord still has to
 * confirm each one; nothing is marked paid here.
 */
export async function submitOutstandingPayments(input: {
  tenancyId: string;
  method: string;
  outstanding: { billId: string; tenancyId: string; amount: number }[];
}): Promise<number> {
  if (input.outstanding.length === 0) return 0;
  if (input.outstanding.some(item => !(parseMoney(String(item.amount)) > 0))) throw new Error('Invalid amount.');
  const rows = input.outstanding.map((item) => ({
    tenancy_id: item.tenancyId,
    bill_id: item.billId,
    amount: item.amount,
    method: input.method.trim() || null,
    status: 'pending',
  }));
  const { error } = await supabase.from('payments').insert(rows);
  if (error) throw new Error(error.message || 'Could not submit your payment.');
  return rows.length;
}

export interface RenterBillingState extends RenterBillingSnapshot {
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/** Shared hook: one fetch feeds the dashboard, bills, payments and tenancy. */
export function useRenterBillingState(tenancyOnly = false): RenterBillingState {
  const { session } = useAuthSession();
  const renterId = session?.user.id ?? null;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    ownerId: string | null;
    revision: number;
    snapshot: RenterBillingSnapshot;
    error: string | null;
  }>({ ownerId: null, revision: -1, snapshot: EMPTY_BILLING, error: null });

  const reload = useCallback(() => setRevision((value) => value + 1), []);
  useFocusEffect(useCallback(() => {
    if (!renterId) return;
    let sequence = 0;
    function refresh(id: string) {
      const request = ++sequence;
      void (tenancyOnly ? fetchRenterTenancy(id).then(tenancy => ({ ...EMPTY_BILLING, tenancy })) : fetchRenterBilling(id))
      .then((next) => {
        if (request !== sequence) return;
        setResult({ ownerId: renterId, revision, snapshot: next, error: null });
      })
      .catch((cause: unknown) => {
        if (request !== sequence) return;
        setResult({
          ownerId: renterId,
          revision,
          snapshot: EMPTY_BILLING,
          error: cause instanceof Error ? cause.message : 'Could not load your billing details.',
        });
      });
    }
    refresh(renterId);
    // Match My Requests polling even when Realtime publication is disabled.
    const timer = setInterval(() => refresh(renterId), 30000);
    return () => {
      sequence++;
      clearInterval(timer);
    };
  }, [renterId, revision, tenancyOnly]));

  const fresh = result.ownerId === renterId && result.revision === revision;

  return {
    ...(renterId && result.ownerId === renterId ? result.snapshot : EMPTY_BILLING),
    loading: renterId ? !fresh : false,
    error: renterId && fresh ? result.error : null,
    reload,
  };
}
