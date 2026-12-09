export const VEHICLE_TYPES = [
  { value: 'car', label: 'Car' },
  { value: 'bike', label: 'Bike' },
  { value: 'scooter', label: 'Scooter' },
  { value: 'other', label: 'Other' },
];

export const MEMBER_ROLES = [
  { value: 'owner', label: 'Owner' },
  { value: 'tenant', label: 'Tenant' },
  { value: 'family', label: 'Family member' },
];

export function titleCase(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/\b[a-z]/g, (char) => char.toUpperCase());
}

export function typeLabel(type) {
  return VEHICLE_TYPES.find((item) => item.value === type)?.label || 'Vehicle';
}

export function roleLabel(role) {
  return MEMBER_ROLES.find((item) => item.value === role)?.label || titleCase(role);
}

export function vehicleTitle(vehicle) {
  return [vehicle.make, vehicle.model].filter(Boolean).join(' ') || typeLabel(vehicle.type);
}

/** Pretty plate for display, e.g. MH12AB4521 -> MH 12 AB 4521 (Indian format, best effort). */
export function prettyPlate(value = '') {
  const plate = String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const match = plate.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/);
  if (!match) return plate;
  return [match[1], match[2], match[3], match[4]].filter(Boolean).join(' ');
}

export function plateForSearch(value = '') {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** tel: and wa.me need digits; Indian numbers get the 91 country code. */
export function phoneDial(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
}

export function visiblePhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  return digits;
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function timeAgo(value) {
  if (!value) return '';
  const date = new Date(value);
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} h ago`;
  if (seconds < 604800) return `${Math.round(seconds / 86400)} d ago`;
  return date.toLocaleDateString();
}
