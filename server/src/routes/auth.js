import express from 'express';
import bcrypt from 'bcryptjs';
import { Member } from '../models/Member.js';
import { Vehicle } from '../models/Vehicle.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { loginLimiter, registerLimiter, writeLimiter } from '../middleware/rateLimiters.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import {
  readEmail,
  readEnum,
  readId,
  readPassword,
  readPhone,
  readString,
  readVehicleNumber,
} from '../utils/validate.js';
import { MEMBER_ROLES } from '../models/Member.js';
import { readFlat } from '../utils/flats.js';
import { recordAudit } from '../utils/audit.js';
import { serializeMember, serializeVehicle } from '../services/serialize.js';

const router = express.Router();

function authPayload(member, vehicles = []) {
  return {
    token: signToken(member),
    user: { ...serializeMember(member.toObject(), { includePrivate: true }), vehicles },
  };
}

router.post(
  '/register',
  registerLimiter,
  asyncHandler(async (req, res) => {
    const name = readString(req.body.name, 'Name', { required: true, min: 2, max: 80 });
    const phone = readPhone(req.body.phone);
    // A/B: 4 floors of 4 flats (A-101..A-404). C: row houses 1-5. D: row houses 1-10.
    const flat = readFlat(req.body.wing, req.body.flatNumber);
    const email = readEmail(req.body.email);
    const role = readEnum(req.body.role, 'Role', MEMBER_ROLES, 'owner');
    const password = readPassword(req.body.password);

    const existing = await Member.findOne({ phone }).select('_id status');
    if (existing) {
      throw new ApiError(409, 'This phone number is already registered. Try signing in instead.');
    }

    const member = new Member({
      name,
      phone,
      email,
      flatNumber: flat.flatNumber,
      wing: flat.wing,
      role,
      status: 'pending',
      isActive: true,
    });
    await member.setPassword(password);
    await member.save();

    await recordAudit(
      { user: null, ip: req.ip, headers: req.headers },
      {
        action: 'register.requested',
        targetType: 'member',
        targetId: member._id,
        description: `${name} (${flat.wing ? `${flat.wing}-${flat.flatNumber}` : flat.flatNumber}) requested access`,
      }
    );

    res.status(201).json({
      message:
        'Registration received. A committee admin will verify your details and approve your access.',
      status: 'pending',
    });
  })
);

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const phone = readPhone(req.body.phone);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!password) throw new ApiError(400, 'Password is required');

    const member = await Member.findOne({ phone }).select('+passwordHash');

    if (!member || !(await member.verifyPassword(password))) {
      await recordAudit(
        { user: null, ip: req.ip, headers: req.headers },
        {
          action: 'login.failed',
          targetType: 'auth',
          description: `Failed sign-in for phone ending ${phone.slice(-4)}`,
        }
      );
      throw new ApiError(401, 'Incorrect phone number or password');
    }

    if (!member.isActive) {
      throw new ApiError(403, 'This account has been deactivated. Please contact the committee.');
    }
    if (member.status !== 'active') {
      throw new ApiError(
        403,
        member.status === 'rejected'
          ? 'Your registration was not approved. Please contact the committee.'
          : 'Your account is still awaiting committee approval.'
      );
    }

    member.lastLoginAt = new Date();
    await member.save({ timestamps: false });

    const vehicles = await Vehicle.find({ owner: member._id }).select('-owner').lean();
    await recordAudit(
      { user: member, ip: req.ip, headers: req.headers },
      { action: 'login.success', targetType: 'auth', description: 'Signed in' }
    );

    res.json(authPayload(member, vehicles.map((vehicle) => serializeVehicle(vehicle))));
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const vehicles = await Vehicle.find({ owner: req.user._id }).select('-owner').lean();
    res.json({
      user: {
        ...serializeMember(req.user.toObject(), { includePrivate: true }),
        vehicles: vehicles.map((vehicle) => serializeVehicle(vehicle)),
      },
    });
  })
);

/** Residents may edit their own contact details and password, never their flat, role or status. */
router.patch(
  '/me',
  requireAuth,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const member = await Member.findById(req.user._id).select('+passwordHash');

    if (req.body.name !== undefined) {
      member.name = readString(req.body.name, 'Name', { required: true, min: 2, max: 80 });
    }
    if (req.body.email !== undefined) {
      member.email = readEmail(req.body.email);
    }
    if (req.body.photoUrl !== undefined) {
      const photoUrl = readString(req.body.photoUrl, 'Photo URL', { max: 500 });
      if (photoUrl && !/^https?:\/\//i.test(photoUrl)) {
        throw new ApiError(400, 'Photo URL must start with http:// or https://');
      }
      member.photoUrl = photoUrl;
    }

    if (req.body.newPassword) {
      const currentPassword = String(req.body.currentPassword || '');
      if (!currentPassword) throw new ApiError(400, 'Enter your current password to set a new one');
      const ok = await member.verifyPassword(currentPassword);
      if (!ok) throw new ApiError(401, 'Current password is incorrect');
      const newPassword = readPassword(req.body.newPassword, 'New password');
      if (await bcrypt.compare(newPassword, member.passwordHash)) {
        throw new ApiError(400, 'New password must be different from the current password');
      }
      await member.setPassword(newPassword);
    }

    await member.save();
    await recordAudit(
      { user: member, ip: req.ip, headers: req.headers },
      { action: 'profile.updated', targetType: 'member', targetId: member._id, description: 'Updated own profile' }
    );

    const vehicles = await Vehicle.find({ owner: member._id }).select('-owner').lean();
    res.json({
      message: 'Profile updated',
      user: {
        ...serializeMember(member.toObject(), { includePrivate: true }),
        vehicles: vehicles.map((vehicle) => serializeVehicle(vehicle)),
      },
    });
  })
);

router.post(
  '/me/vehicles',
  requireAuth,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const vehicleNumber = readVehicleNumber(req.body.vehicleNumber);
    const existing = await Vehicle.findOne({ vehicleNumber });
    if (existing) {
      throw new ApiError(409, 'This vehicle number is already registered in the society');
    }

    const vehicle = await Vehicle.create({
      vehicleNumber,
      type: readEnum(req.body.type, 'Vehicle type', ['car', 'bike', 'scooter', 'other'], 'car'),
      make: readString(req.body.make, 'Make', { max: 40 }) || '',
      model: readString(req.body.model, 'Model', { max: 60 }) || '',
      color: readString(req.body.color, 'Colour', { max: 40 }) || '',
      parkingSlot: readString(req.body.parkingSlot, 'Parking slot', { max: 20 }) || '',
      owner: req.user._id,
    });

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'vehicle.added',
        targetType: 'vehicle',
        targetId: vehicle._id,
        description: `Added own vehicle ${vehicle.vehicleNumber}`,
      }
    );

    res.status(201).json({ message: 'Vehicle added', vehicle: serializeVehicle(vehicle) });
  })
);

router.patch(
  '/me/vehicles/:id',
  requireAuth,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const vehicle = await Vehicle.findOne({ _id: readId(req.params.id), owner: req.user._id });
    if (!vehicle) throw new ApiError(404, 'Vehicle not found on your account');

    if (req.body.vehicleNumber !== undefined) {
      const vehicleNumber = readVehicleNumber(req.body.vehicleNumber);
      if (vehicleNumber !== vehicle.vehicleNumber) {
        const clash = await Vehicle.findOne({ vehicleNumber });
        if (clash) throw new ApiError(409, 'Another member already registered this vehicle number');
        vehicle.vehicleNumber = vehicleNumber;
      }
    }
    if (req.body.type !== undefined) {
      vehicle.type = readEnum(req.body.type, 'Vehicle type', ['car', 'bike', 'scooter', 'other'], vehicle.type);
    }
    if (req.body.make !== undefined) vehicle.make = readString(req.body.make, 'Make', { max: 40 }) || '';
    if (req.body.model !== undefined) vehicle.model = readString(req.body.model, 'Model', { max: 60 }) || '';
    if (req.body.color !== undefined) vehicle.color = readString(req.body.color, 'Colour', { max: 40 }) || '';
    if (req.body.parkingSlot !== undefined) {
      vehicle.parkingSlot = readString(req.body.parkingSlot, 'Parking slot', { max: 20 }) || '';
    }

    await vehicle.save();
    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'vehicle.updated',
        targetType: 'vehicle',
        targetId: vehicle._id,
        description: `Updated own vehicle ${vehicle.vehicleNumber}`,
      }
    );

    res.json({ message: 'Vehicle updated', vehicle: serializeVehicle(vehicle) });
  })
);

router.delete(
  '/me/vehicles/:id',
  requireAuth,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const vehicle = await Vehicle.findOneAndDelete({
      _id: readId(req.params.id),
      owner: req.user._id,
    });
    if (!vehicle) throw new ApiError(404, 'Vehicle not found on your account');

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'vehicle.removed',
        targetType: 'vehicle',
        targetId: vehicle._id,
        description: `Removed own vehicle ${vehicle.vehicleNumber}`,
      }
    );

    res.json({ message: 'Vehicle removed' });
  })
);

export default router;
