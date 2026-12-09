import { AuditLog } from '../models/AuditLog.js';

/** Never throws: an audit failure must not take down the request that succeeded. */
export async function recordAudit(req, { action, targetType = '', targetId = '', description = '' }) {
  try {
    await AuditLog.create({
      actor: req.user?._id,
      actorName: req.user?.name || '',
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      description,
      ip: req.ip || req.socket?.remoteAddress || '',
      userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
    });
  } catch (error) {
    console.error('[audit] failed to write log', error.message);
  }
}
