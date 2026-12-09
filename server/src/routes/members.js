import express from 'express';
import { Member, MEMBER_ROLES, formatFlat } from '../models/Member.js';
import { Vehicle } from '../models/Vehicle.js';
import { Report } from '../models/Report.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { writeLimiter } from '../middleware/rateLimiters.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import {
  readBoolean,
  readEmail,
  readEnum,
  readId,
  readPassword,
  readPhone,
  readString,
  readVehicleNumber,
} from '../utils/validate.js';
import { readFlat } from '../utils/flats.js';
import { recordAudit } from '../utils/audit.js';
import { serializeMember, serializeVehicle } from '../services/serialize.js';

const router = express.Router();

router.use(requireAuth);

/** Any signed-in resident may open a member card (phone is visible only after approval). */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const member = await Member.findOne({
      _id: readId(req.params.id),
      status: 'active',
      isActive: true,
    });
    if (!member) throw new ApiError(404, 'Resident not found');

    const vehicles = await Vehicle.find({ owner: member._id }).select('-owner').lean();
    res.json({
      member: {
        ...serializeMember(member.toObject()),
        vehicles: vehicles.map((vehicle) => serializeVehicle(vehicle)),
      },
    });
  })
);

/* ------------------------------- admin ------------------------------- */

router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const filter = {};

    if (req.query.status && ['pending', 'active', 'rejected', 'all'].includes(req.query.status)) {
      if (req.query.status !== 'all') filter.status = req.query.status;
    }
    if (req.query.wing) filter.wing = String(req.query.wing).toUpperCase();
    if (req.query.q) {
      const pattern = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: pattern, $options: 'i' } },
        { phone: { $regex: pattern, $options: 'i' } },
        { flatNumber: { $regex: pattern, $options: 'i' } },
      ];
    }

    const [members, total] = await Promise.all([
      Member.find(filter)
        .sort({ status: 1, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Member.countDocuments(filter),
    ]);

    const counts = await Vehicle.aggregate([
      { $match: { owner: { $in: members.map((member) => member._id) } } },
      { $group: { _id: '$owner', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((row) => [String(row._id), row.count]));

    res.json({
      members: members.map((member) =>
        serializeMember(member, {
          includePrivate: true,
          vehicleCount: countMap.get(String(member._id)) || 0,
        })
      ),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  })
);

router.post(
  '/',
  requireAdmin,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const phone = readPhone(req.body.phone);
    const existing = await Member.findOne({ phone });
    if (existing) throw new ApiError(409, 'A member with this phone number already exists');

    const password = req.body.password
      ? readPassword(req.body.password)
      : process.env.IMPORT_DEFAULT_PASSWORD || 'Society@123';
    const flat = readFlat(req.body.wing, req.body.flatNumber);

    const member = new Member({
      name: readString(req.body.name, 'Name', { required: true, min: 2, max: 80 }),
      phone,
      email: readEmail(req.body.email),
      flatNumber: flat.flatNumber,
      wing: flat.wing,
      role: readEnum(req.body.role, 'Role', MEMBER_ROLES, 'owner'),
      photoUrl: readString(req.body.photoUrl, 'Photo URL', { max: 500 }) || '',
      isAdmin: readBoolean(req.body.isAdmin, false),
      status: readEnum(req.body.status, 'Status', ['pending', 'active', 'rejected'], 'active'),
      isActive: true,
    });
    await member.setPassword(password);
    await member.save();

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'member.created',
        targetType: 'member',
        targetId: member._id,
        description: `Added ${member.name} (${formatFlat(member.wing, member.flatNumber)})`,
      }
    );

    const vehicles = await Vehicle.find({ owner: member._id }).select('-owner').lean();
    res.status(201).json({
      message: 'Member added',
      member: {
        ...serializeMember(member.toObject(), { includePrivate: true, vehicleCount: vehicles.length }),
        vehicles: vehicles.map((vehicle) => serializeVehicle(vehicle)),
      },
      temporaryPassword: req.body.password ? undefined : password,
    });
  })
);

router.patch(
  '/:id',
  requireAdmin,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const member = await Member.findById(readId(req.params.id)).select('+passwordHash');
    if (!member) throw new ApiError(404, 'Member not found');

    if (req.body.name !== undefined) {
      member.name = readString(req.body.name, 'Name', { required: true, min: 2, max: 80 });
    }
    if (req.body.phone !== undefined) {
      const phone = readPhone(req.body.phone);
      if (phone !== member.phone) {
        const clash = await Member.findOne({ phone, _id: { $ne: member._id } });
        if (clash) throw new ApiError(409, 'Another member already uses this phone number');
        member.phone = phone;
      }
    }
    if (req.body.email !== undefined) member.email = readEmail(req.body.email);
    if (req.body.flatNumber !== undefined || req.body.wing !== undefined) {
      // Validate the pair as it will be stored, so moving a resident between blocks stays in the layout.
      const flat = readFlat(
        req.body.wing !== undefined ? req.body.wing : member.wing,
        req.body.flatNumber !== undefined ? req.body.flatNumber : member.flatNumber
      );
      member.wing = flat.wing;
      member.flatNumber = flat.flatNumber;
    }
    if (req.body.role !== undefined) member.role = readEnum(req.body.role, 'Role', MEMBER_ROLES, member.role);
    if (req.body.photoUrl !== undefined) {
      member.photoUrl = readString(req.body.photoUrl, 'Photo URL', { max: 500 }) || '';
    }
    if (req.body.isActive !== undefined) member.isActive = readBoolean(req.body.isActive, member.isActive);
    if (req.body.isAdmin !== undefined) member.isAdmin = readBoolean(req.body.isAdmin, member.isAdmin);
    if (req.body.status !== undefined) {
      member.status = readEnum(req.body.status, 'Status', ['pending', 'active', 'rejected'], member.status);
    }
    if (req.body.password) {
      await member.setPassword(readPassword(req.body.password));
    }

    await member.save();

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'member.updated',
        targetType: 'member',
        targetId: member._id,
        description: `Updated ${member.name} (${formatFlat(member.wing, member.flatNumber)})`,
      }
    );

    const vehicles = await Vehicle.find({ owner: member._id }).select('-owner').lean();
    res.json({
      message: 'Member updated',
      member: {
        ...serializeMember(member.toObject(), { includePrivate: true, vehicleCount: vehicles.length }),
        vehicles: vehicles.map((vehicle) => serializeVehicle(vehicle)),
      },
    });
  })
);

router.post(
  '/:id/approve',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const member = await Member.findById(readId(req.params.id));
    if (!member) throw new ApiError(404, 'Member not found');

    member.status = 'active';
    member.isActive = true;
    await member.save();

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'member.approved',
        targetType: 'member',
        targetId: member._id,
        description: `Approved ${member.name} (${formatFlat(member.wing, member.flatNumber)})`,
      }
    );

    res.json({ message: `${member.name} approved`, member: serializeMember(member.toObject(), { includePrivate: true }) });
  })
);

router.post(
  '/:id/reject',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const member = await Member.findById(readId(req.params.id));
    if (!member) throw new ApiError(404, 'Member not found');

    member.status = 'rejected';
    await member.save();

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'member.rejected',
        targetType: 'member',
        targetId: member._id,
        description: `Rejected ${member.name} (${formatFlat(member.wing, member.flatNumber)})`,
      }
    );

    res.json({ message: `${member.name} rejected`, member: serializeMember(member.toObject(), { includePrivate: true }) });
  })
);

router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const member = await Member.findById(readId(req.params.id));
    if (!member) throw new ApiError(404, 'Member not found');
    if (String(member._id) === String(req.user._id)) {
      throw new ApiError(400, 'You cannot delete your own admin account');
    }

    await Vehicle.deleteMany({ owner: member._id });
    await Report.updateMany({ reporter: member._id }, { status: 'resolved' });
    await member.deleteOne();

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'member.deleted',
        targetType: 'member',
        targetId: member._id,
        description: `Deleted ${member.name} (${formatFlat(member.wing, member.flatNumber)}) and their vehicles`,
      }
    );

    res.json({ message: 'Member and their vehicles removed' });
  })
);

export default router;
