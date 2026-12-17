import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
    adminEmail: { type: String, default: '' },
    action: { type: String, required: true },
    module: { type: String, required: true },
    targetId: { type: String, default: '' },
    summary: { type: String, default: '' },
    ip: { type: String, default: '' },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ module: 1, createdAt: -1 });

export default mongoose.model('AuditLog', auditLogSchema);
