import express from 'express';
import { Report } from '../models/Report.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { reportLimiter } from '../middleware/rateLimiters.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { readEnum, readId, readString } from '../utils/validate.js';
import { recordAudit } from '../utils/audit.js';
import { formatFlat } from '../models/Member.js';
import { normalizeVehicleNumber } from '../utils/normalize.js';

const router = express.Router();
router.use(requireAuth);

/** "Not registered - possibly a visitor": residents can flag it for the committee. */
router.post(
  '/',
  reportLimiter,
  asyncHandler(async (req, res) => {
    const vehicleNumber = normalizeVehicleNumber(req.body.vehicleNumber || '');
    if (vehicleNumber.length < 3) throw new ApiError(400, 'Enter a valid vehicle number');

    const note = readString(req.body.note, 'Note', { max: 500 }) || '';

    const report = await Report.create({
      vehicleNumber,
      note,
      reporter: req.user._id,
      reporterName: req.user.name,
      reporterFlat: formatFlat(req.user.wing, req.user.flatNumber),
    });

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'report.created',
        targetType: 'report',
        targetId: report._id,
        description: `Reported unknown vehicle ${vehicleNumber}`,
      }
    );

    res.status(201).json({
      message: 'Report sent to the committee. Thank you!',
      report: {
        id: String(report._id),
        vehicleNumber: report.vehicleNumber,
        status: report.status,
        createdAt: report.createdAt,
      },
    });
  })
);

router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.status && ['open', 'resolved'].includes(String(req.query.status))) {
      filter.status = String(req.query.status);
    }
    const reports = await Report.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({
      reports: reports.map((report) => ({
        id: String(report._id),
        vehicleNumber: report.vehicleNumber,
        note: report.note,
        reporterName: report.reporterName,
        reporterFlat: report.reporterFlat,
        status: report.status,
        createdAt: report.createdAt,
      })),
    });
  })
);

router.patch(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const report = await Report.findById(readId(req.params.id));
    if (!report) throw new ApiError(404, 'Report not found');

    report.status = readEnum(req.body.status, 'Status', ['open', 'resolved'], report.status);
    await report.save();

    await recordAudit(
      { user: req.user, ip: req.ip, headers: req.headers },
      {
        action: 'report.updated',
        targetType: 'report',
        targetId: report._id,
        description: `Marked report ${report.vehicleNumber} as ${report.status}`,
      }
    );

    res.json({ message: 'Report updated', status: report.status });
  })
);

export default router;
