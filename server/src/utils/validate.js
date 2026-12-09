import { ApiError } from './ApiError.js';
import { normalizeName, normalizePhone, normalizeVehicleNumber } from './normalize.js';

export function readString(value, field, { required = false, min = 0, max = 120 } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new ApiError(400, `${field} is required`);
    return undefined;
  }
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new ApiError(400, `${field} must be text`);
  }
  const text = normalizeName(String(value));
  if (!text) {
    if (required) throw new ApiError(400, `${field} is required`);
    return '';
  }
  if (text.length < min) throw new ApiError(400, `${field} must be at least ${min} characters`);
  if (text.length > max) throw new ApiError(400, `${field} must be at most ${max} characters`);
  return text;
}

export function readPhone(value, field = 'phone', { required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new ApiError(400, `${field} is required`);
    return undefined;
  }
  const phone = normalizePhone(value);
  if (!/^\d{10,15}$/.test(phone)) {
    throw new ApiError(400, `${field} must be a valid phone number with 10 to 15 digits`);
  }
  return phone;
}

export function readEmail(value, field = 'email', { required = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new ApiError(400, `${field} is required`);
    return '';
  }
  const email = String(value).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
    throw new ApiError(400, `${field} must be a valid email address`);
  }
  return email;
}

export function readPassword(value, field = 'password') {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
    throw new ApiError(400, `${field} must be between 8 and 128 characters`);
  }
  return value;
}

export function readVehicleNumber(value, field = 'vehicleNumber') {
  const normalized = normalizeVehicleNumber(value || '');
  if (normalized.length < 3 || normalized.length > 15) {
    throw new ApiError(400, `${field} must be a valid vehicle number (3-15 characters)`);
  }
  return normalized;
}

export function readEnum(value, field, allowed, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (!allowed.includes(normalized)) {
    throw new ApiError(400, `${field} must be one of: ${allowed.join(', ')}`);
  }
  return normalized;
}

export function readBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  return ['true', '1', 'yes', 'y'].includes(String(value).trim().toLowerCase());
}

export function readId(value, field = 'id') {
  const id = String(value || '').trim();
  if (!/^[a-f0-9]{24}$/i.test(id)) throw new ApiError(400, `${field} is not a valid id`);
  return id;
}
