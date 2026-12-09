import mongoose from 'mongoose';

const { Schema } = mongoose;

const auditLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'Member', index: true },
    actorName: { type: String, default: '' },
    action: { type: String, required: true, index: true },
    targetType: { type: String, enum: ['member', 'vehicle', 'auth', 'report', 'import', ''], default: '' },
    targetId: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 500 },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
