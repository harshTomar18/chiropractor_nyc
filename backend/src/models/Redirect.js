import mongoose from 'mongoose';

const redirectSchema = new mongoose.Schema(
  {
    sourceUrl: { type: String, required: true, unique: true, trim: true },
    destinationUrl: { type: String, required: true, trim: true },
    type: { type: Number, enum: [301, 302], default: 301 },
    isActive: { type: Boolean, default: true },
    hits: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Redirect', redirectSchema);
