/** Postgres integer counts and numeric(12,2) peso amounts. Validate the whole edit. */
export function countEdit(text: string, max = 2147483647): boolean {
  return text === '' || (/^[1-9]\d*$/.test(text) && Number(text) <= max);
}

export function parseCount(text: string, max?: number): number {
  return text && countEdit(text, max) ? Number(text) : NaN;
}

export function moneyEdit(text: string, signed = false): boolean {
  const value = signed && text.startsWith('-') ? text.slice(1) : text;
  return value === '' || /^\d{1,10}(?:\.\d{0,2})?$/.test(value);
}

export function parseMoney(text: string, signed = false): number {
  return moneyEdit(text, signed) && /\d$/.test(text) ? Number(text) : NaN;
}

export function databaseNumber(value: unknown): number {
  if ((typeof value === 'string' && value.trim() !== '' || typeof value === 'number') && Number.isFinite(Number(value))) {
    return Number(value);
  }
  throw new Error('A required numeric value is missing or invalid. Refresh the record.');
}
