import mongoose from 'mongoose';

const crmOutboxEventSchema = new mongoose.Schema(
  {
    externalLeadId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    leadModel: {
      type: String,
      enum: ['ContactInquiry', 'Appointment'],
      required: true,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'synced', 'failed'],
      default: 'pending',
    },
    crmLeadId: {
      type: String,
      default: '',
      trim: true,
    },
    isDuplicate: {
      type: Boolean,
      default: false,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 10,
    },
    nextRetryAt: {
      type: Date,
      default: Date.now,
    },
    lockedAt: {
      type: Date,
      default: null,
    },
    lastStatusCode: {
      type: Number,
      default: null,
    },
    lastError: {
      type: String,
      default: '',
    },
    lastResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    syncedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

crmOutboxEventSchema.index({ status: 1, nextRetryAt: 1 });
crmOutboxEventSchema.index({ status: 1, lockedAt: 1 });

export default mongoose.model('CrmOutboxEvent', crmOutboxEventSchema);
