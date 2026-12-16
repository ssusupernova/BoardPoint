/**
 * Philippine 11-digit local mobile number validation & normalization helpers.
 *
 * UI inputs always display and accept local `09XXXXXXXXX` (11 digits) as strings
 * so the leading zero is preserved. Stored `+639XXXXXXXXX` values are converted
 * back to `09XXXXXXXXX` when loaded into forms.
 */

export const PH_PHONE_PATTERN = /^09[0-9]{9}$/;

export const PH_PHONE_ERROR =
  'Enter a valid 11-digit Philippine mobile number starting with 09.';

/** Strip non-digit characters and clamp to 11 digits. */
export function sanitizePhPhoneInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 11);
}

/** Convert stored `+639XXXXXXXXX` / `639XXXXXXXXX` or `09XXXXXXXXX` to local `09XXXXXXXXX`. */
export function formatPhPhoneForDisplay(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const digits = trimmed.replace(/\D/g, '');
  if (/^639\d{9}$/.test(digits)) {
    return `0${digits.slice(2)}`;
  }
  if (/^09\d{9}$/.test(digits)) {
    return digits;
  }
  return digits.slice(0, 11);
}

/** Validate local 11-digit `09XXXXXXXXX` format (accepting `+63` normalized strings if unchanged). */
export function isValidPhPhone(value: string): boolean {
  const local = formatPhPhoneForDisplay(value);
  return PH_PHONE_PATTERN.test(local);
}

/** Normalize valid local `09XXXXXXXXX` to `+639XXXXXXXXX` for Supabase storage. */
export function normalizePhPhoneForStorage(value: string): string {
  const local = formatPhPhoneForDisplay(value);
  if (PH_PHONE_PATTERN.test(local)) {
    return `+63${local.slice(1)}`;
  }
  return value.trim();
}
