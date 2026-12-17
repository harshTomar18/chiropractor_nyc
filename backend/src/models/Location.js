import mongoose from 'mongoose';
import { seoSubSchema } from './SeoSchema.js';

const locationFaqSchema = new mongoose.Schema(
  {
    q: { type: String, trim: true, default: '' },
    a: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    borough: { type: String, required: true, trim: true },
    heroEyebrow: { type: String, trim: true, default: '' },
    heroHeading: { type: String, trim: true, default: '' },
    heroDescription: { type: String, trim: true, default: '' },
    trustNote: { type: String, trim: true, default: '' },
    address: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    hours: { type: String, trim: true, default: '' },
    transit: { type: String, trim: true, default: '' },
    coordinates: {
      lat: { type: Number, default: 40.758 },
      lng: { type: Number, default: -73.9855 },
      x: { type: Number, default: 50 },
      y: { type: Number, default: 50 },
    },
    nearbyAreas: { type: [String], default: [] },
    highlights: { type: [String], default: [] },
    availableServices: { type: [String], default: [] },
    conditionsTreated: { type: [String], default: [] },
    providersHeading: { type: String, trim: true, default: '' },
    providersDescription: { type: String, trim: true, default: '' },
    aboutEyebrow: { type: String, trim: true, default: '' },
    aboutTitle: { type: String, trim: true, default: '' },
    aboutImage: { type: String, trim: true, default: '' },
    aboutContent: { type: String, default: '' },
    image: { type: String, trim: true, default: '' },
    overviewImage: { type: String, trim: true, default: '' },
    galleryImages: { type: [String], default: [] },
    faqs: { type: [locationFaqSchema], default: [] },
    ctaHeading: { type: String, trim: true, default: '' },
    ctaDescription: { type: String, trim: true, default: '' },
    ctaText: { type: String, trim: true, default: 'Book Evaluation' },
    seoContent: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    seo: { type: seoSubSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export default mongoose.model('Location', locationSchema);
