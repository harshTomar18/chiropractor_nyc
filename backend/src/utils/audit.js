import AuditLog from '../models/AuditLog.js';

export async function recordAudit(req, { action, module, targetId = '', summary = '' }) {
  try {
    await AuditLog.create({
      adminId: req.user?._id || null,
      adminEmail: req.user?.email || '',
      action,
      module,
      targetId: String(targetId || ''),
      summary,
      ip: req.ip || '',
    });
  } catch (err) {
    console.error('[AuditLog Error]', err.message);
  }
}
