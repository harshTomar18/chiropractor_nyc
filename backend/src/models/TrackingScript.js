import mongoose from 'mongoose';

export const SCRIPT_PLACEMENTS = ['HEAD', 'BODY_START', 'BODY_END'];
export const SCRIPT_STATUSES = ['published', 'draft'];

const trackingScriptSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    scriptCode: {
      type: String,
      required: true,
    },
    placement: {
      type: String,
      enum: SCRIPT_PLACEMENTS,
      default: 'HEAD',
    },
    status: {
      type: String,
      enum: SCRIPT_STATUSES,
      default: 'published',
    },
    targeting: {
      mode: {
        type: String,
        enum: ['all', 'specific'],
        default: 'all',
      },
      paths: {
        type: [String],
        default: [],
      },
    },
    detectedIds: {
      type: [String],
      default: [],
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: String,
      default: '',
    },
    updatedBy: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

trackingScriptSchema.index({ status: 1, isActive: 1, placement: 1, order: 1 });

export default mongoose.model('TrackingScript', trackingScriptSchema);
