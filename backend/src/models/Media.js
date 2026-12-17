import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, trim: true },
    originalName: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    webpUrl: { type: String, trim: true, default: '' },
    thumbnailUrl: { type: String, trim: true, default: '' },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    altText: { type: String, trim: true, default: '' },
    title: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    category: {
      type: String,
      enum: ['general', 'hero', 'specialty', 'doctor', 'location', 'blog', 'seo', 'brand'],
      default: 'general',
    },
    storageProvider: { type: String, enum: ['local', 's3'], default: 'local' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  },
  { timestamps: true }
);

mediaSchema.index({ category: 1, createdAt: -1 });
mediaSchema.index({ title: 'text', altText: 'text', originalName: 'text' });

export default mongoose.model('Media', mediaSchema);
