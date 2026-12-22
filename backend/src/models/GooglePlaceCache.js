import mongoose from 'mongoose';

const googlePlaceCacheSchema = new mongoose.Schema(
  {
    cacheKey: { type: String, required: true, unique: true, index: true },
    kind: { type: String, enum: ['search', 'details'], required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: true }
);

const GooglePlaceCache =
  mongoose.models.GooglePlaceCache ||
  mongoose.model('GooglePlaceCache', googlePlaceCacheSchema);

export default GooglePlaceCache;
