import { Member, formatFlat } from '../models/Member.js';
import { Vehicle } from '../models/Vehicle.js';
import {
  escapeRegex,
  normalizeFlatNumber,
  normalizeName,
  normalizeVehicleNumber,
  tokenize,
} from '../utils/normalize.js';
import { ApiError } from '../utils/ApiError.js';

const MAX_MEMBERS = 20;
const MAX_VEHICLES = 40;

/**
 * One query box, four kinds of match:
 *  - plate (partial, separators ignored): "4521", "MH12 4521", "mh-12-ab-4521"
 *  - car details: "white swift"
 *  - resident name (partial): "rajesh"
 *  - flat: "B-204", "b204"
 *
 * Every token must match somewhere (AND across tokens, OR across fields), so
 * "white swift" does not return every white car and every Swift.
 */
export async function searchDirectory(rawQuery) {
  const query = normalizeName(rawQuery || '');
  if (query.length < 2) {
    throw new ApiError(400, 'Type at least 2 characters to search');
  }

  const tokens = tokenize(query, 5);
  const patterns = tokens.map((token) => escapeRegex(token));
  const compactPatterns = tokens.map((token) => escapeRegex(normalizeFlatNumber(token)));
  const platePatterns = tokens.map((token) => escapeRegex(normalizeVehicleNumber(token)));

  // An empty pattern would match every document, so every optional clause is guarded.
  const memberConditions = patterns.map((pattern, index) => {
    const clauses = [
      { name: { $regex: pattern, $options: 'i' } },
      { flatNumber: { $regex: pattern, $options: 'i' } },
      { wing: { $regex: pattern, $options: 'i' } },
      { phone: { $regex: pattern, $options: 'i' } },
    ];
    // "B-204" is stored as wing B + flat 204 + flatNormalized B204.
    if (compactPatterns[index]) {
      clauses.push({ flatNormalized: { $regex: compactPatterns[index], $options: 'i' } });
    }
    return { $or: clauses };
  });

  const members = await Member.find({
    status: 'active',
    isActive: true,
    ...(memberConditions.length ? { $and: memberConditions } : {}),
  })
    .select('name phone flatNumber wing role photoUrl isAdmin')
    .limit(MAX_MEMBERS)
    .lean();

  const matchedMemberIds = members.map((member) => member._id);

  const vehicleConditions = patterns.map((pattern, index) => {
    const clauses = [
      { make: { $regex: pattern, $options: 'i' } },
      { model: { $regex: pattern, $options: 'i' } },
      { color: { $regex: pattern, $options: 'i' } },
      { parkingSlot: { $regex: pattern, $options: 'i' } },
    ];
    const plate = platePatterns[index];
    if (plate) clauses.push({ vehicleNumber: { $regex: plate, $options: 'i' } });
    if (matchedMemberIds.length) clauses.push({ owner: { $in: matchedMemberIds } });
    return { $or: clauses };
  });

  const rawVehicles = await Vehicle.find(
    vehicleConditions.length ? { $and: vehicleConditions } : {}
  )
    .populate('owner', 'name phone flatNumber wing role status isActive')
    .limit(MAX_VEHICLES)
    .lean();

  // Vehicles belonging to a matched resident (so "B-204" lists their cars too).
  let ownedVehicles = [];
  if (matchedMemberIds.length) {
    ownedVehicles = await Vehicle.find({ owner: { $in: matchedMemberIds } })
      .populate('owner', 'name phone flatNumber wing role status isActive')
      .limit(MAX_VEHICLES)
      .lean();
  }

  const byId = new Map();
  [...rawVehicles, ...ownedVehicles].forEach((vehicle) => {
    const owner = vehicle.owner;
    if (!owner || owner.status !== 'active' || owner.isActive === false) return;
    byId.set(String(vehicle._id), vehicle);
  });

  const upperQuery = query.toUpperCase();
  const compactQuery = normalizeVehicleNumber(query);

  const vehicles = [...byId.values()]
    .map((vehicle) => {
      let score = 3;
      if (vehicle.vehicleNumber === compactQuery) score = 0;
      else if (compactQuery && vehicle.vehicleNumber.startsWith(compactQuery)) score = 1;
      else if (vehicle.vehicleNumber.includes(compactQuery || '\u0000')) score = 2;
      return { vehicle, score };
    })
    .sort((a, b) => a.score - b.score || a.vehicle.vehicleNumber.localeCompare(b.vehicle.vehicleNumber))
    .map(({ vehicle }) => {
      const owner = vehicle.owner;
      return {
        id: String(vehicle._id),
        vehicleNumber: vehicle.vehicleNumber,
        type: vehicle.type,
        make: vehicle.make || '',
        model: vehicle.model || '',
        color: vehicle.color || '',
        parkingSlot: vehicle.parkingSlot || '',
        owner: {
          id: String(owner._id),
          name: owner.name,
          phone: owner.phone,
          flatNumber: owner.flatNumber,
          wing: owner.wing || '',
          flatLabel: formatFlat(owner.wing, owner.flatNumber),
          role: owner.role,
          photoUrl: owner.photoUrl || '',
        },
      };
    });

  const vehiclesByOwner = new Map();
  vehicles.forEach((vehicle) => {
    const list = vehiclesByOwner.get(vehicle.owner.id) || [];
    list.push({
      id: vehicle.id,
      vehicleNumber: vehicle.vehicleNumber,
      type: vehicle.type,
      make: vehicle.make,
      model: vehicle.model,
      color: vehicle.color,
      parkingSlot: vehicle.parkingSlot,
    });
    vehiclesByOwner.set(vehicle.owner.id, list);
  });

  const memberResults = members
    .map((member) => {
      const name = member.name.toLowerCase();
      const flat = formatFlat(member.wing, member.flatNumber).toLowerCase();
      const lowered = query.toLowerCase();
      let score = 3;
      if (name === lowered) score = 0;
      else if (name.startsWith(lowered)) score = 1;
      else if (flat === lowered) score = 1;
      else if (name.includes(lowered)) score = 2;
      return { member, score };
    })
    .sort((a, b) => a.score - b.score || a.member.name.localeCompare(b.member.name))
    .map(({ member }) => ({
      id: String(member._id),
      name: member.name,
      phone: member.phone,
      flatNumber: member.flatNumber,
      wing: member.wing || '',
      flatLabel: formatFlat(member.wing, member.flatNumber),
      role: member.role,
      photoUrl: member.photoUrl || '',
      vehicles: vehiclesByOwner.get(String(member._id)) || [],
    }));

  return {
    query,
    normalizedQuery: compactQuery,
    vehicles,
    members: memberResults,
    total: vehicles.length + memberResults.length,
  };
}
