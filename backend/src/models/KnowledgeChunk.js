import mongoose from 'mongoose';

const knowledgeChunkSchema = new mongoose.Schema(
  {
    sourceType: {
      type: String,
      required: true,
      enum: ['page', 'doctor', 'specialty', 'condition', 'location', 'blog', 'faq', 'settings'],
      index: true,
    },
    sourceId: { type: String, required: true, index: true },
    chunkIndex: { type: Number, required: true, default: 0 },
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true, index: true },
    text: { type: String, required: true },
    contentHash: { type: String, required: true },
    embedding: { type: [Number], default: [] },
    metadata: {
      borough: { type: String, default: '' },
      specialty: { type: String, default: '' },
      conditions: { type: [String], default: [] },
      tags: { type: [String], default: [] },
      imageAlts: { type: [String], default: [] },
    },
  },
  { timestamps: true }
);

knowledgeChunkSchema.index({ sourceType: 1, sourceId: 1, chunkIndex: 1 }, { unique: true });
knowledgeChunkSchema.index({ title: 'text', text: 'text' });

export default mongoose.model('KnowledgeChunk', knowledgeChunkSchema);
