/**
 * Normalization rules shared by the API and the seed script.
 * Vehicle numbers and flat numbers are stored in a canonical form so that
 * "MH 12-AB 4521", "mh12ab4521" and "4521" all match the same record.
 */

export function normalizeVehicleNumber(value = '') {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function normalizeFlatNumber(value = '') {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function normalizeWing(value = '') {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
}

/** Digits only, so tel: and wa.me links are always valid. */
export function normalizePhone(value = '') {
  let digits = String(value).replace(/\D/g, '');
  // Indian local numbers are commonly written with a trunk 0: 098765 43210
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

export function normalizeName(value = '') {
  return String(value).replace(/\s+/g, ' ').trim();
}

export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Splits a search query into at most `max` tokens, normalized for regex search. */
export function tokenize(value = '', max = 5) {
  return normalizeName(value)
    .split(' ')
    .map((token) => token.trim())
    .filter(Boolean)
    .slice(0, max);
}

/** Phone shown to residents: 98765 43210 for 10-digit numbers. */
export function formatPhoneForDisplay(phone = '') {
  const digits = normalizePhone(phone);
  if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return digits;
}
