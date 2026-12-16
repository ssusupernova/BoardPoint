import type { LandlordData, LandlordTenant } from './landlordData';
import { manilaDate, MONTH_ABBRS, monthWindow, parseISODate } from '../utils/date';
import { moderationAllowsDiscovery } from './listingRules';

export type ChartPeriod = 'This year' | 'Last year' | 'Last 6 months';
export const periods: ChartPeriod[] = ['This year', 'Last year', 'Last 6 months'];

export function monthAt(day: string, offset = 0) {
  const date = parseISODate(day)!;
  const start = new Date(date.getFullYear(), date.getMonth() + offset, 1);
  const year = start.getFullYear();
  const index = start.getMonth();
  const label = MONTH_ABBRS[index];
  return { ...monthWindow(year, index), year, label, title: `${label} ${year}` };
}

function lease(t: LandlordTenant) {
  if (t.status !== 'Active' && t.status !== 'Former') return null;
  const start = t.moveInAt ? manilaDate(t.moveInAt) : t.leaseStart;
  const end = t.moveOutAt ? manilaDate(t.moveOutAt) : t.leaseEnd;
  // A declined inquiry is also stored as ended. Never infer a stay from a request.
  if (t.status === 'Former' && !t.moveOutAt && !t.moveInAt) return null;
  return { start, end, former: t.status === 'Former', renter: t.renterId, room: t.roomId };
}

export function dashboardStats(data: LandlordData, owner: string, today: string, selected: string, period: ChartPeriod) {
  const month = monthAt(selected);
  const cutoff = month.end < today ? month.end : today;
  const current = month.start <= today && month.end >= today;
  const owned = data.properties.filter(p => p.landlordId === owner);
  const ids = new Set(owned.map(p => p.id));
  const rooms = new Set(owned.flatMap(p => p.rooms.map(r => r.id)));
  const inventory = owned.filter(p => p.listingStatus === 'Published' && moderationAllowsDiscovery(p.moderationStatus))
    .flatMap(p => p.rooms).filter(r => r.availability !== 'Maintenance');
  const created = owned.map(p => p.createdAt && manilaDate(p.createdAt));
  const properties = current ? owned.length : created.some(date => !date) ? null : created.filter(date => date && date <= cutoff).length;
  // Capacity/room state are mutable. Without dated inventory snapshots, past
  // bed and vacancy counts cannot be reconstructed from today's room rows.
  const capacity = current ? inventory.reduce((sum,r) => sum + r.maxCapacity, 0) : null;
  const renters = new Set<string>();
  const occupied = new Set<string>();
  const holds = new Set<string>();
  let incomplete = false;
  for (const t of data.tenants) {
    if (!ids.has(t.propertyId)) continue;
    if (t.roomId && t.status === 'Reserved' && (!t.leaseStart || t.leaseStart <= today) && (!t.leaseEnd || t.leaseEnd > today)) holds.add(t.roomId);
    const l = lease(t);
    if (!l) continue;
    if (!l.former && l.room && (!l.start || l.start <= today) && (!l.end || l.end > today)) occupied.add(l.room);
    if ((l.start && l.start > cutoff) || (l.end && l.end <= month.start)) continue;
    if ((!l.start && !current) || (l.former && !l.end) || !l.renter) incomplete = true;
    else renters.add(l.renter);
  }
  let requestsToday = 0;
  const counts = new Map<string, number>();
  for (const request of data.requests) {
    if (!ids.has(request.propertyId) || !rooms.has(request.roomId)) continue;
    const date = manilaDate(request.createdAt);
    if (!date || date > today) continue;
    if (date === today) requestsToday++;
    const key = date.slice(0,7);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const rolling = period === 'Last 6 months';
  const first = rolling ? -5 : 1 - Number(today.slice(5,7)) - (period === 'Last year' ? 12 : 0);
  const series = Array.from({ length: rolling ? 6 : 12 }, (_, i) => {
    const m = monthAt(today, first + i);
    const now = m.start <= today && today <= m.end;
    return { ...m, future: m.start > today,
      requests: m.start > today ? null : counts.get(m.start.slice(0,7)) ?? 0,
      occupied: now ? inventory.filter(r => occupied.has(r.id) || r.availability === 'Occupied').length : null,
      available: now ? inventory.filter(r => r.availability === 'Available' && !occupied.has(r.id) && !holds.has(r.id)).length : null,
    };
  });
  return { month, current, properties, capacity, tenants: incomplete ? null : renters.size, requestsToday, series };
}
