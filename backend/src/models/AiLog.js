import mongoose from 'mongoose';

const aiLogSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['triage', 'chat'], default: 'chat' },
    question: { type: String, required: true, trim: true, maxlength: 1000 },
    preferredLocation: { type: String, default: 'all' },
    recommendedSpecialty: { type: String, default: '' },
  },
  { timestamps: true }
);

aiLogSchema.index({ createdAt: -1 });

export default mongoose.model('AiLog', aiLogSchema);
