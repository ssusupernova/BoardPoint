import type { PaymentOverview, TenantStatus } from '@/data/mock';

export type StatusVariant = 'neutral' | 'success' | 'warning' | 'info';

/** Every status that can be rendered through a StatusBadge. */
export type StatusInput = TenantStatus | PaymentOverview['status'];

/** Map a domain status onto a StatusBadge colour variant. */
export function statusVariant(status: StatusInput | string): StatusVariant {
  if (/^due/i.test(status)) return 'warning';
  switch (status) {
    case 'Active':
    case 'Completed':
    case 'Paid':
      return 'success';
    case 'Unpaid':
      return 'warning';
    case 'Reserved':
    case 'Scheduled':
    case 'Due soon':
    case 'In progress':
      return 'info';
    case 'Rejected':
      return 'neutral';
    default:
      return 'neutral';
  }
}
