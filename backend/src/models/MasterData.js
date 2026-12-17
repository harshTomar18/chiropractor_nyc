import mongoose from 'mongoose';

export const MASTER_DATA_TYPES = [
  'location',
  'specialty',
  'condition',
  'treatment',
  'procedure',
  'insurance',
  'language',
  'category',
];

const masterDataSchema = new mongoose.Schema(
  {
    type: { type: String, enum: MASTER_DATA_TYPES, required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, trim: true, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

masterDataSchema.index({ type: 1, slug: 1 }, { unique: true });

export default mongoose.model('MasterData', masterDataSchema);
