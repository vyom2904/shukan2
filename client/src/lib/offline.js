/**
 * Offline directory: every successful search merges its rows into a compact
 * localStorage copy, so a resident stuck in the basement parking (no signal)
 * can still find the car they saved earlier.
 *
 * This is deliberately opt-in local storage on the resident's own device, not a
 * service-worker cache of API responses.
 */
const DIRECTORY_KEY = 'sc_directory_cache_v1';
const RECENT_KEY = 'sc_recent_searches_v1';
const MAX_CACHED = 400;
const MAX_RECENT = 6;

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const compactPlate = (value = '') => String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');

export function cacheResults(results) {
  if (!results) return;
  const store = readJson(DIRECTORY_KEY, { updatedAt: null, members: [], vehicles: [] });

  const memberMap = new Map(store.members.map((member) => [member.id, member]));
  const vehicleMap = new Map(store.vehicles.map((vehicle) => [vehicle.id, vehicle]));

  (results.members || []).forEach((member) => {
    memberMap.set(member.id, {
      id: member.id,
      name: member.name,
      phone: member.phone,
      flatLabel: member.flatLabel,
      flatNumber: member.flatNumber,
      wing: member.wing,
      role: member.role,
      vehicles: (member.vehicles || []).map((vehicle) => ({
        id: vehicle.id,
        vehicleNumber: vehicle.vehicleNumber,
        type: vehicle.type,
        make: vehicle.make,
        model: vehicle.model,
        color: vehicle.color,
      })),
    });
  });

  (results.vehicles || []).forEach((vehicle) => {
    vehicleMap.set(vehicle.id, {
      id: vehicle.id,
      vehicleNumber: vehicle.vehicleNumber,
      type: vehicle.type,
      make: vehicle.make,
      model: vehicle.model,
      color: vehicle.color,
      parkingSlot: vehicle.parkingSlot,
      owner: vehicle.owner,
    });
  });

  // Keep the cache bounded: newest writes win, oldest entries drop off.
  const members = [...memberMap.values()].slice(-MAX_CACHED);
  const vehicles = [...vehicleMap.values()].slice(-MAX_CACHED);

  writeJson(DIRECTORY_KEY, { updatedAt: new Date().toISOString(), members, vehicles });
}

export function readCacheMeta() {
  const store = readJson(DIRECTORY_KEY, { updatedAt: null, members: [], vehicles: [] });
  return {
    updatedAt: store.updatedAt,
    members: store.members.length,
    vehicles: store.vehicles.length,
  };
}

export function clearCache() {
  localStorage.removeItem(DIRECTORY_KEY);
}

/** Same matching rules as the API, run against the cached rows. */
export function searchOffline(rawQuery) {
  const query = String(rawQuery || '').trim();
  const store = readJson(DIRECTORY_KEY, { updatedAt: null, members: [], vehicles: [] });

  if (query.length < 2) {
    return { query, vehicles: [], members: [], total: 0, offline: true, updatedAt: store.updatedAt };
  }

  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  const plateTokens = tokens.map(compactPlate).filter(Boolean);

  const matches = (haystacks) =>
    tokens.every((token, index) =>
      haystacks.some(
        (value) =>
          String(value || '').toLowerCase().includes(token) ||
          (plateTokens[index] && compactPlate(value).includes(plateTokens[index]))
      )
    );

  const members = store.members.filter((member) =>
    matches([member.name, member.flatLabel, member.wing, member.flatNumber, member.phone])
  );

  const memberIds = new Set(members.map((member) => member.id));

  const vehicles = store.vehicles.filter((vehicle) => {
    const owner = vehicle.owner || {};
    const ownedByMatchedMember = memberIds.has(owner.id);
    return (
      ownedByMatchedMember ||
      matches([vehicle.vehicleNumber, vehicle.make, vehicle.model, vehicle.color, owner.name, owner.flatLabel])
    );
  });

  return {
    query,
    vehicles,
    members,
    total: vehicles.length + members.length,
    offline: true,
    updatedAt: store.updatedAt,
  };
}

/* ------------------------------ recent ------------------------------ */

export function readRecentSearches() {
  const value = readJson(RECENT_KEY, []);
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
}

export function saveRecentSearch(query) {
  const clean = String(query || '').trim();
  if (clean.length < 2) return;
  const recent = readRecentSearches().filter((item) => item.toLowerCase() !== clean.toLowerCase());
  writeJson(RECENT_KEY, [clean, ...recent].slice(0, MAX_RECENT));
}

export function clearRecentSearches() {
  localStorage.removeItem(RECENT_KEY);
}
