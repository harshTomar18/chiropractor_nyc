import mongoose from 'mongoose';
import { seoSubSchema } from './SeoSchema.js';

const doctorSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    initials: { type: String, trim: true, default: '' },
    role: { type: String, required: true, trim: true },
    specialty: { type: String, required: true, trim: true },
    specialtySlug: { type: String, required: true, trim: true, lowercase: true },
    location: { type: String, required: true, trim: true },
    locationSlug: { type: String, required: true, trim: true, lowercase: true },
    borough: { type: String, trim: true, default: '' },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    credentials: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, default: '' },
    education: { type: String, trim: true, default: '' },
    languages: { type: [String], default: ['English'] },
    experienceYears: { type: Number, default: 0 },
    clinicInfo: { type: String, trim: true, default: '' },
    workingHours: { type: String, trim: true, default: '' },
    contactPhone: { type: String, trim: true, default: '' },
    contactEmail: { type: String, trim: true, default: '' },
    callClicks: { type: Number, default: 0 },
    acceptedInsurance: { type: [String], default: [] },
    conditionsTreated: { type: [String], default: [] },
    procedures: { type: [String], default: [] },
    services: { type: [String], default: [] },
    certifications: { type: [String], default: [] },
    affiliations: { type: [String], default: [] },
    firstVisitApproach: { type: String, trim: true, default: '' },
    patientReviews: {
      type: [
        {
          author: { type: String, trim: true, default: '' },
          rating: { type: Number, default: 5, min: 1, max: 5 },
          comment: { type: String, trim: true, default: '' },
          date: { type: String, trim: true, default: '' },
          source: { type: String, enum: ['manual', 'google'], default: 'manual' },
          profilePhotoUrl: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
    },
    googlePlaceId: { type: String, trim: true, default: '' },
    googlePlaceName: { type: String, trim: true, default: '' },
    googleMapsUrl: { type: String, trim: true, default: '' },
    googleReviewCount: { type: Number, default: 0 },
    googleReviewsSyncedAt: { type: Date, default: null },
    faqs: {
      type: [
        {
          question: { type: String, trim: true, default: '' },
          answer: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
    },
    nextAvailable: { type: String, trim: true, default: 'Same-Day Available' },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    image: { type: String, trim: true, default: '' },
    featured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    seo: { type: seoSubSchema, default: () => ({}) },
  },
  { timestamps: true }
);

doctorSchema.index({ isActive: 1, featured: -1, order: 1 });
doctorSchema.index({ specialtySlug: 1, locationSlug: 1 });

export default mongoose.model('Doctor', doctorSchema);
