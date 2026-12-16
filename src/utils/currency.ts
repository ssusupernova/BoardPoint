import { formatNumber } from '@/utils/date';

/** Format a peso amount with thousands separators: 3500 -> "₱3,500". */
export function formatPeso(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  const [whole, cents] = Math.abs(amount).toFixed(2).split('.');
  return `${amount < 0 ? '-' : ''}₱${formatNumber(whole)}${cents === '00' ? '' : `.${cents}`}`;
}
