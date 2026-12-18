import mongoose from 'mongoose';

const aiMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'model'], required: true },
    text: { type: String, required: true },
    sources: {
      type: [
        {
          title: { type: String, default: '' },
          url: { type: String, default: '' },
          sourceType: { type: String, default: '' },
        },
      ],
      default: [],
    },
    unanswered: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const aiConversationSchema = new mongoose.Schema(
  {
    conversationId: { type: String, required: true, unique: true, index: true },
    preferredLocation: { type: String, default: 'all' },
    lastIntent: { type: String, default: 'general_guidance' },
    hasUnanswered: { type: Boolean, default: false, index: true },
    messages: { type: [aiMessageSchema], default: [] },
  },
  { timestamps: true }
);

aiConversationSchema.index({ updatedAt: -1 });

export default mongoose.model('AiConversation', aiConversationSchema);
