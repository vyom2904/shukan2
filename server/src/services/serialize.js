import { formatFlat } from '../models/Member.js';

/** Plain-object member shape for API responses (works with .lean() docs). */
export function serializeMember(member, { includePrivate = false, vehicleCount = undefined } = {}) {
  const data = {
    id: String(member._id),
    name: member.name,
    phone: member.phone,
    flatNumber: member.flatNumber,
    wing: member.wing || '',
    flatLabel: formatFlat(member.wing, member.flatNumber),
    role: member.role,
    photoUrl: member.photoUrl || '',
    isAdmin: Boolean(member.isAdmin),
    createdAt: member.createdAt,
  };

  if (includePrivate) {
    data.email = member.email || '';
    data.status = member.status;
    data.isActive = member.isActive !== false;
    data.updatedAt = member.updatedAt;
    if (vehicleCount !== undefined) data.vehicleCount = vehicleCount;
  }

  return data;
}

export function serializeVehicle(vehicle, owner = null) {
  const ownerDoc = owner || (vehicle.owner && typeof vehicle.owner === 'object' ? vehicle.owner : null);
  return {
    id: String(vehicle._id),
    vehicleNumber: vehicle.vehicleNumber,
    type: vehicle.type,
    make: vehicle.make || '',
    model: vehicle.model || '',
    color: vehicle.color || '',
    parkingSlot: vehicle.parkingSlot || '',
    ownerId: ownerDoc?._id ? String(ownerDoc._id) : vehicle.owner ? String(vehicle.owner) : '',
    ownerName: ownerDoc?.name || '',
    ownerFlat: ownerDoc ? formatFlat(ownerDoc.wing, ownerDoc.flatNumber) : '',
  };
}
