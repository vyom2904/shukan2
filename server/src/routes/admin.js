import express from 'express';
import { Member, MEMBER_ROLES, formatFlat } from '../models/Member.js';
import { Vehicle } from '../models/Vehicle.js';
import { AuditLog } from '../models/AuditLog.js';
import { Report } from '../models/Report.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { writeLimiter } from '../middleware/rateLimiters.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { parseCsvObjects, toCsv } from '../utils/csv.js';
import { readFlat } from '../utils/flats.js';
import { normalizePhone, normalizeVehicleNumber } from '../utils/normalize.js';
import { readEnum, readPhone, readString } from '../utils/validate.js';
import { recordAudit } from '../utils/audit.js';
import { serializeMember, serializeVehicle } from '../services/serialize.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

/* ------------------------------- overview ------------------------------- */

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [members, pending, vehicles, openReports, admins] = await Promise.all([
      Member.countDocuments({ status: 'active' }),
      Member.countDocuments({ status: 'pending' }),
      Vehicle.countDocuments(),
      Report.countDocuments({ status: 'open' }),
      Member.countDocuments({ isAdmin: true, status: 'active' }),
    ]);
    res.json({ members, pending, vehicles, openReports, admins });
  })
);

/** One link (and QR code, drawn on the client) for the society WhatsApp group. */
router.get(
  '/invite',
  asyncHandler(async (_req, res) => {
    const baseUrl = (process.env.PUBLIC_APP_URL || process.env.CLIENT_ORIGINS?.split(',')[0] || 'http://localhost:5173')
      .trim()
      .replace(/\/$/, '');
    res.json({
      registerUrl: `${baseUrl}/register?invite=society`,
      appUrl: baseUrl,
      message:
        'Residents of the society can register with this link. Each request is verified and approved by a committee admin before the directory unlocks.',
    });
  })
);

/* ------------------------------- audit log ------------------------------- */

router.get(
  '/audit',
  asyncHandler(async (req, res) => {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(limit).lean();
    res.json({
      logs: logs.map((log) => ({
        id: String(log._id),
        actorName: log.actorName || 'System',
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        description: log.description,
        ip: log.ip,
        createdAt: log.createdAt,
      })),
    });
  })
);

/* -------------------------------- export -------------------------------- */

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const type = String(req.query.type || 'members').toLowerCase();

    if (type === 'vehicles') {
      const vehicles = await Vehicle.find({}).populate('owner', 'name phone flatNumber wing').lean();
      const csv = toCsv(
        [
          { key: 'vehicleNumber', label: 'vehicleNumber' },
          { key: 'type', label: 'type' },
          { key: 'make', label: 'make' },
          { key: 'model', label: 'model' },
          { key: 'color', label: 'color' },
          { key: 'parkingSlot', label: 'parkingSlot' },
          { key: 'ownerName', label: 'ownerName' },
          { key: 'ownerPhone', label: 'ownerPhone' },
          { key: 'ownerFlat', label: 'ownerFlat' },
          { key: 'ownerRole', label: 'ownerRole' },
        ],
        vehicles.map((vehicle) => ({
          vehicleNumber: vehicle.vehicleNumber,
          type: vehicle.type,
          make: vehicle.make,
          model: vehicle.model,
          color: vehicle.color,
          parkingSlot: vehicle.parkingSlot,
          ownerName: vehicle.owner?.name || '',
          ownerPhone: vehicle.owner?.phone || '',
          ownerFlat: vehicle.owner ? formatFlat(vehicle.owner.wing, vehicle.owner.flatNumber) : '',
          ownerRole: vehicle.owner?.role || '',
        }))
      );

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="societyconnect-vehicles.csv"');
      return res.send(csv);
    }

    const members = await Member.find({}).sort({ wing: 1, flatNumber: 1 }).lean();
    const vehicles = await Vehicle.find({}).select('owner vehicleNumber type make model color parkingSlot').lean();
    const byOwner = new Map();
    vehicles.forEach((vehicle) => {
      const key = String(vehicle.owner);
      byOwner.set(key, [...(byOwner.get(key) || []), vehicle]);
    });

    const rows = [];
    members.forEach((member) => {
      const owned = byOwner.get(String(member._id)) || [];
      const base = {
        name: member.name,
        phone: member.phone,
        email: member.email || '',
        flat: formatFlat(member.wing, member.flatNumber),
        wing: member.wing || '',
        flatNumber: member.flatNumber,
        role: member.role,
        status: member.status,
        isAdmin: member.isAdmin ? 'yes' : 'no',
        isActive: member.isActive ? 'yes' : 'no',
      };
      if (owned.length === 0) {
        rows.push({ ...base, vehicleNumber: '', vehicleType: '', make: '', model: '', color: '', parkingSlot: '' });
      } else {
        owned.forEach((vehicle) => {
          rows.push({
            ...base,
            vehicleNumber: vehicle.vehicleNumber,
            vehicleType: vehicle.type,
            make: vehicle.make,
            model: vehicle.model,
            color: vehicle.color,
            parkingSlot: vehicle.parkingSlot,
          });
        });
      }
    });

    const csv = toCsv(
      [
        { key: 'name', label: 'name' },
        { key: 'phone', label: 'phone' },
        { key: 'email', label: 'email' },
        { key: 'flat', label: 'flat' },
        { key: 'wing', label: 'wing' },
        { key: 'flatNumber', label: 'flatNumber' },
        { key: 'role', label: 'role' },
        { key: 'status', label: 'status' },
        { key: 'isAdmin', label: 'isAdmin' },
        { key: 'isActive', label: 'isActive' },
        { key: 'vehicleNumber', label: 'vehicleNumber' },
        { key: 'vehicleType', label: 'vehicleType' },
        { key: 'make', label: 'make' },
        { key: 'model', label: 'model' },
        { key: 'color', label: 'color' },
        { key: 'parkingSlot', label: 'parkingSlot' },
      ],
      rows
    );

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      { action: 'data.exported', targetType: 'member', description: 'Exported member directory to CSV' }
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="societyconnect-members.csv"');
    res.send(csv);
  })
);

/* -------------------------------- import -------------------------------- */

const HEADER_HINTS = ['name', 'phone', 'flat', 'flatnumber', 'wing', 'role', 'vehiclenumber'];

router.post(
  '/import',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const csvText = typeof req.body.csv === 'string' ? req.body.csv : '';
    if (!csvText.trim()) throw new ApiError(400, 'Paste CSV data or upload a .csv file first');

    const rows = parseCsvObjects(csvText);
    if (rows.length === 0) throw new ApiError(400, 'No data rows found in the CSV');
    if (rows.length > 500) throw new ApiError(400, 'Import at most 500 rows at a time');

    const headers = Object.keys(rows[0]);
    if (!HEADER_HINTS.some((hint) => headers.includes(hint))) {
      throw new ApiError(
        400,
        'CSV must include at least a name and phone column. Download the template from the admin panel.'
      );
    }

    const fallbackPassword = process.env.IMPORT_DEFAULT_PASSWORD || 'Society@123';
    const summary = { membersCreated: 0, membersUpdated: 0, vehiclesAdded: 0, vehiclesUpdated: 0, errors: [] };

    for (const [index, row] of rows.entries()) {
      const line = index + 2; // header is line 1
      try {
        const name = readString(row.name, 'Name', { required: true, min: 2, max: 80 });
        const phone = readPhone(row.phone || row.mobile || row.phonenumber);

        let member = await Member.findOne({ phone }).select('+passwordHash');

        // The flat must exist in the society layout; the wing from the row (or the existing member) completes it.
        const flatInput = row.flatnumber || row.flat || row.unit || row.flatno || '';
        const wingInput = row.wing ? row.wing : member?.wing || '';
        const flat =
          flatInput || row.wing !== undefined
            ? readFlat(wingInput, flatInput || member?.flatNumber || '')
            : null;

        if (member) {
          member.name = name;
          if (flat) {
            member.wing = flat.wing;
            member.flatNumber = flat.flatNumber;
          }
          if (row.email !== undefined) member.email = readString(row.email, 'Email', { max: 160 }) || '';
          if (row.role) member.role = readEnum(row.role, 'Role', MEMBER_ROLES, member.role);
          if (member.status === 'pending' && String(row.status || '').toLowerCase() !== 'pending') {
            member.status = 'active';
          }
          await member.save();
          summary.membersUpdated += 1;
        } else {
          if (!flat) throw new Error('Flat number and wing are required for new members');
          member = new Member({
            name,
            phone,
            email: readString(row.email, 'Email', { max: 160 }) || '',
            flatNumber: flat.flatNumber,
            wing: flat.wing,
            role: readEnum(row.role, 'Role', MEMBER_ROLES, 'owner'),
            status: readEnum(row.status, 'Status', ['pending', 'active', 'rejected'], 'active'),
            isActive: true,
          });
          await member.setPassword(row.password || fallbackPassword);
          await member.save();
          summary.membersCreated += 1;
        }

        const plate = normalizeVehicleNumber(row.vehiclenumber || row.vehicle || row.vehicleno || '');
        if (plate.length >= 3) {
          const existingVehicle = await Vehicle.findOne({ vehicleNumber: plate });
          const payload = {
            vehicleNumber: plate,
            type: readEnum(row.vehicletype || row.type, 'Vehicle type', ['car', 'bike', 'scooter', 'other'], 'car'),
            make: readString(row.make, 'Make', { max: 40 }) || '',
            model: readString(row.model, 'Model', { max: 60 }) || '',
            color: readString(row.color, 'Colour', { max: 40 }) || '',
            parkingSlot: readString(row.parkingslot, 'Parking slot', { max: 20 }) || '',
            owner: member._id,
          };

          if (existingVehicle) {
            Object.assign(existingVehicle, payload);
            await existingVehicle.save();
            summary.vehiclesUpdated += 1;
          } else {
            await Vehicle.create(payload);
            summary.vehiclesAdded += 1;
          }
        }
      } catch (error) {
        summary.errors.push({ line, message: error.message });
      }
    }

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'data.imported',
        targetType: 'import',
        description: `Imported CSV: ${summary.membersCreated} new members, ${summary.membersUpdated} updated, ${summary.vehiclesAdded + summary.vehiclesUpdated} vehicles`,
      }
    );

    res.json({ message: 'Import finished', summary });
  })
);

/* ------------------------------ import template ------------------------------ */

router.get(
  '/import/template',
  asyncHandler(async (_req, res) => {
    const csv = toCsv(
      [
        { key: 'name', label: 'name' },
        { key: 'phone', label: 'phone' },
        { key: 'email', label: 'email' },
        { key: 'flatNumber', label: 'flatNumber' },
        { key: 'wing', label: 'wing' },
        { key: 'role', label: 'role' },
        { key: 'vehicleNumber', label: 'vehicleNumber' },
        { key: 'vehicleType', label: 'vehicleType' },
        { key: 'make', label: 'make' },
        { key: 'model', label: 'model' },
        { key: 'color', label: 'color' },
        { key: 'parkingSlot', label: 'parkingSlot' },
      ],
      [
        {
          name: 'Ramesh Pawar',
          phone: '9820098200',
          email: 'ramesh@example.com',
          flatNumber: '204',
          wing: 'B',
          role: 'owner',
          vehicleNumber: 'MH12AB4521',
          vehicleType: 'car',
          make: 'Maruti',
          model: 'Swift',
          color: 'white',
          parkingSlot: 'B-12',
        },
        {
          name: 'Ramesh Pawar',
          phone: '9820098200',
          email: '',
          flatNumber: '204',
          wing: 'B',
          role: 'owner',
          vehicleNumber: 'MH12CD7788',
          vehicleType: 'scooter',
          make: 'Honda',
          model: 'Activa',
          color: 'grey',
          parkingSlot: '',
        },
      ]
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="societyconnect-import-template.csv"');
    res.send(csv);
  })
);

/* ------------------------------- helper: vehicles per member ------------------------------- */

router.get(
  '/members/:id/vehicles',
  asyncHandler(async (req, res) => {
    const vehicles = await Vehicle.find({ owner: req.params.id }).select('-owner').lean();
    res.json({ vehicles: vehicles.map((vehicle) => serializeVehicle(vehicle)) });
  })
);

export default router;
