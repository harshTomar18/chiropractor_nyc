import mongoose from 'mongoose';

const aiLogSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['triage', 'chat', 'hybrid_chat', 'website_rag'], default: 'chat' },
    conversationId: { type: String, default: '' },
    question: { type: String, required: true, trim: true, maxlength: 1000 },
    preferredLocation: { type: String, default: 'all' },
    recommendedSpecialty: { type: String, default: '' },
    unanswered: { type: Boolean, default: false },
    sources: {
      type: [
        {
          title: { type: String, default: '' },
          url: { type: String, default: '' },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

aiLogSchema.index({ createdAt: -1 });

export default mongoose.model('AiLog', aiLogSchema);
