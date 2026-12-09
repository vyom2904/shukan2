import express from 'express';
import { Member } from '../models/Member.js';
import { Vehicle } from '../models/Vehicle.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { writeLimiter } from '../middleware/rateLimiters.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import {
  readEnum,
  readId,
  readString,
  readVehicleNumber,
} from '../utils/validate.js';
import { recordAudit } from '../utils/audit.js';
import { serializeVehicle } from '../services/serialize.js';
import { formatFlat } from '../models/Member.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

const VEHICLE_TYPES = ['car', 'bike', 'scooter', 'other'];
const OWNER_FIELDS = 'name phone flatNumber wing role';

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const filter = {};

    if (req.query.type && VEHICLE_TYPES.includes(String(req.query.type))) {
      filter.type = String(req.query.type);
    }
    if (req.query.q) {
      const pattern = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const ownerMatches = await Member.find({
        $or: [
          { name: { $regex: pattern, $options: 'i' } },
          { flatNumber: { $regex: pattern, $options: 'i' } },
        ],
      })
        .select('_id')
        .limit(200)
        .lean();

      filter.$or = [
        { vehicleNumber: { $regex: pattern.replace(/[^A-Za-z0-9]/g, '').toUpperCase(), $options: 'i' } },
        { make: { $regex: pattern, $options: 'i' } },
        { model: { $regex: pattern, $options: 'i' } },
        { color: { $regex: pattern, $options: 'i' } },
        { owner: { $in: ownerMatches.map((member) => member._id) } },
      ];
    }

    const [vehicles, total] = await Promise.all([
      Vehicle.find(filter)
        .populate('owner', OWNER_FIELDS)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Vehicle.countDocuments(filter),
    ]);

    res.json({
      vehicles: vehicles.map((vehicle) => ({
        ...serializeVehicle(vehicle),
        ownerName: vehicle.owner?.name || '(deleted member)',
        ownerFlat: vehicle.owner ? formatFlat(vehicle.owner.wing, vehicle.owner.flatNumber) : '',
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  })
);

router.post(
  '/',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const vehicleNumber = readVehicleNumber(req.body.vehicleNumber);
    const ownerId = readId(req.body.owner, 'Owner');

    const owner = await Member.findById(ownerId);
    if (!owner) throw new ApiError(404, 'Owner not found');
    if (await Vehicle.findOne({ vehicleNumber })) {
      throw new ApiError(409, 'This vehicle number is already registered');
    }

    const vehicle = await Vehicle.create({
      vehicleNumber,
      owner: owner._id,
      type: readEnum(req.body.type, 'Vehicle type', VEHICLE_TYPES, 'car'),
      make: readString(req.body.make, 'Make', { max: 40 }) || '',
      model: readString(req.body.model, 'Model', { max: 60 }) || '',
      color: readString(req.body.color, 'Colour', { max: 40 }) || '',
      parkingSlot: readString(req.body.parkingSlot, 'Parking slot', { max: 20 }) || '',
    });

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'vehicle.created',
        targetType: 'vehicle',
        targetId: vehicle._id,
        description: `Added ${vehicle.vehicleNumber} for ${owner.name}`,
      }
    );

    res.status(201).json({ message: 'Vehicle added', vehicle: serializeVehicle(vehicle, owner) });
  })
);

router.patch(
  '/:id',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const vehicle = await Vehicle.findById(readId(req.params.id));
    if (!vehicle) throw new ApiError(404, 'Vehicle not found');

    if (req.body.vehicleNumber !== undefined) {
      const vehicleNumber = readVehicleNumber(req.body.vehicleNumber);
      if (vehicleNumber !== vehicle.vehicleNumber) {
        if (await Vehicle.findOne({ vehicleNumber })) {
          throw new ApiError(409, 'Another vehicle already uses this number');
        }
        vehicle.vehicleNumber = vehicleNumber;
      }
    }
    if (req.body.owner !== undefined) {
      const owner = await Member.findById(readId(req.body.owner, 'Owner'));
      if (!owner) throw new ApiError(404, 'Owner not found');
      vehicle.owner = owner._id;
    }
    if (req.body.type !== undefined) {
      vehicle.type = readEnum(req.body.type, 'Vehicle type', VEHICLE_TYPES, vehicle.type);
    }
    if (req.body.make !== undefined) vehicle.make = readString(req.body.make, 'Make', { max: 40 }) || '';
    if (req.body.model !== undefined) vehicle.model = readString(req.body.model, 'Model', { max: 60 }) || '';
    if (req.body.color !== undefined) vehicle.color = readString(req.body.color, 'Colour', { max: 40 }) || '';
    if (req.body.parkingSlot !== undefined) {
      vehicle.parkingSlot = readString(req.body.parkingSlot, 'Parking slot', { max: 20 }) || '';
    }

    await vehicle.save();
    const owner = await Member.findById(vehicle.owner);

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'vehicle.updated',
        targetType: 'vehicle',
        targetId: vehicle._id,
        description: `Updated ${vehicle.vehicleNumber}`,
      }
    );

    res.json({ message: 'Vehicle updated', vehicle: serializeVehicle(vehicle, owner) });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const vehicle = await Vehicle.findByIdAndDelete(readId(req.params.id));
    if (!vehicle) throw new ApiError(404, 'Vehicle not found');

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'vehicle.deleted',
        targetType: 'vehicle',
        targetId: vehicle._id,
        description: `Deleted ${vehicle.vehicleNumber}`,
      }
    );

    res.json({ message: 'Vehicle removed' });
  })
);

export default router;
