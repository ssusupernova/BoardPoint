import type { LandlordData, LandlordProperty, LandlordTenant } from './landlordData';
import { manilaDate, MONTH_ABBRS, monthWindow, parseISODate } from '../utils/date';
import { moderationAllowsDiscovery } from './listingRules';

export function monthAt(day: string, offset = 0) {
  const date = parseISODate(day)!;
  const start = new Date(date.getFullYear(), date.getMonth() + offset, 1);
  const year = start.getFullYear();
  const index = start.getMonth();
  const label = MONTH_ABBRS[index];
  return { ...monthWindow(year, index), year, label, title: `${label} ${year}` };
}

export type Capacity = { total: number; occupied: number; available: number; reserved: number; unavailable: number };
const empty = (): Capacity => ({ total: 0, occupied: 0, available: 0, reserved: 0, unavailable: 0 });

// Inventory is mutable. Report today's physical use separately from marketable
// places, including the unused part of an exclusive private room.
function snapshot(property: LandlordProperty, tenants: LandlordTenant[], today: string) {
  const result = empty();
  for (const room of property.rooms) {
    if (!Number.isInteger(room.maxCapacity) || room.maxCapacity < 1) return null;
    const commitments = tenants.filter(t => t.propertyId === property.id && t.roomId === room.id &&
      (t.status === 'Active' || t.status === 'Reserved'));
    let occupied = 0, reserved = 0;
    for (const t of commitments) {
      if ((t.leaseStart && t.leaseStart > today) || (t.leaseEnd && t.leaseEnd < today)) continue;
      if (!t.occupantCount || !Number.isInteger(t.occupantCount) || t.occupantCount < 1) return null;
      if (t.status === 'Reserved') reserved += t.occupantCount;
      else occupied += t.occupantCount;
    }
    const free = room.maxCapacity - occupied - reserved;
    if (free < 0) return null;
    const open = property.listingStatus === 'Published' && moderationAllowsDiscovery(property.moderationStatus) &&
      (room.availability === 'Available' ||
        ((room.availability === 'Occupied' || room.availability === 'Reserved') && commitments.length > 0)) &&
      (room.roomType !== 'Private Room' || occupied + reserved === 0);
    result.total += room.maxCapacity;
    result.occupied += occupied;
    result.reserved += reserved;
    if (open) result.available += free;
    else result.unavailable += free;
  }
  return result;
}

export function dashboardStats(data: LandlordData, owner: string, today: string, selected: string, months: number) {
  const month = monthAt(selected);
  const cutoff = month.end < today ? month.end : today;
  const owned = data.properties.filter(p => p.landlordId === owner);
  const ids = new Set(owned.map(p => p.id));
  const inventory = owned.map(property => ({ property, spaces: snapshot(property, data.tenants, today) }));
  const capacity = inventory.reduce<Capacity | null>((sum, { spaces }) => {
    if (!sum || !spaces) return null;
    for (const key of Object.keys(sum) as (keyof Capacity)[]) sum[key] += spaces[key];
    return sum;
  }, empty());
  const properties = cutoff === today ? owned.length : owned.some(p => !p.createdAt || !manilaDate(p.createdAt))
    ? null : owned.filter(p => manilaDate(p.createdAt!) <= cutoff).length;
  const requests = data.requests.filter(q => ids.has(q.propertyId));
  const requestsToday = requests.filter(q => manilaDate(q.createdAt) === today).length;
  // Payments are confirmed by the loader. Only a matching live rent bill
  // identifies rent; deposits, unlinked receipts and expense lines never do.
  const bills = data.bills.filter(b => ids.has(b.propertyId) && b.kind !== 'expense' && (!b.billType || b.billType === 'rent'));
  const index = new Map(bills.map(b => [b.id,b]));
  const payments = data.payments.filter(p => {
    const bill = index.get(p.billId);
    return bill && bill.propertyId === p.propertyId && bill.tenantId === p.tenantId && p.paidAt <= today;
  });
  const series = Array.from({length:months}, (_,i) => {
    const m = monthAt(selected,i+1-months);
    const end = m.end < today ? m.end : today;
    let cash = 0, balance = 0;
    let reliable = end === today || !data.incompleteRentHistory;
    const paid = new Map<string,number>();
    for (const payment of payments) {
      if (payment.paidAt > end) continue;
      const cents = Math.round(payment.amount * 100);
      if (payment.paidAt >= m.start) cash += cents;
      if (end !== today && (!payment.createdAt || manilaDate(payment.createdAt) > end)) reliable = false;
      paid.set(payment.billId,(paid.get(payment.billId) ?? 0) + cents);
    }
    for (const bill of bills) {
      if (bill.dueDate > end) continue;
      if (end !== today) {
        if (!bill.createdAt || !manilaDate(bill.createdAt)) reliable = false;
        else if (manilaDate(bill.createdAt) > end) continue;
        if (bill.updatedAt && manilaDate(bill.updatedAt) > end) reliable = false;
      }
      const remaining = Math.round(bill.amount * 100) - (paid.get(bill.id) ?? 0);
      if (bill.paidAt && remaining > 0) reliable = false;
      balance += Math.max(0,remaining);
    }
    return { ...m, collected:cash/100, outstanding:reliable ? balance/100 : null };
  });
  return { month, properties, requestsToday, capacity, inventory, series, payments, requests,
    hasRent: bills.length > 0, revenue:series[series.length-1].collected };
}
