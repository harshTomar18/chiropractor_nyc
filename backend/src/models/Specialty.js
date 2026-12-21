import mongoose from 'mongoose';
import { seoSubSchema } from './SeoSchema.js';

const specialtyFaqSchema = new mongoose.Schema(
  {
    q: { type: String, trim: true, default: '' },
    a: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const specialtyStepSchema = new mongoose.Schema(
  {
    step: { type: String, trim: true, default: '' },
    title: { type: String, trim: true, default: '' },
    body: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const specialtySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    code: { type: String, trim: true, default: '01' },
    name: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: 'Specialty Care' },
    tagline: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    duration: { type: String, trim: true, default: 'Initial consultation' },
    heroEyebrow: { type: String, trim: true, default: '' },
    heroHeading: { type: String, trim: true, default: '' },
    heroAccent: { type: String, trim: true, default: 'in New York City' },
    trustText: { type: String, trim: true, default: "Workers' Comp · No-Fault · PPO" },
    image: { type: String, trim: true, default: '' },
    heroImage: { type: String, trim: true, default: '' },
    providersHeading: { type: String, trim: true, default: '' },
    providersDescription: { type: String, trim: true, default: '' },
    aboutEyebrow: { type: String, trim: true, default: 'About This Service' },
    aboutTitle: { type: String, trim: true, default: '' },
    aboutImage: { type: String, trim: true, default: '' },
    aboutContent: { type: String, default: '' },
    symptomsHeading: { type: String, trim: true, default: '' },
    symptomsIntro: { type: String, trim: true, default: '' },
    evaluationHeading: { type: String, trim: true, default: '' },
    evaluationContent: { type: String, default: '' },
    insuranceHeading: { type: String, trim: true, default: '' },
    insuranceContent: { type: String, default: '' },
    conditions: { type: [String], default: [] },
    conditionDescriptions: { type: [String], default: [] },
    protocols: { type: [String], default: [] },
    procedures: { type: [String], default: [] },
    treatments: { type: [String], default: [] },
    steps: { type: [specialtyStepSchema], default: [] },
    faqs: { type: [specialtyFaqSchema], default: [] },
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

export default mongoose.model('Specialty', specialtySchema);
