import mongoose from 'mongoose';
import { seoSubSchema } from './SeoSchema.js';

export const SECTION_TYPES = [
  'hero',
  'ai_triage',
  'pain_discovery',
  'doctors_slider',
  'specialties_grid',
  'journey_steps',
  'network_stats',
  'locations_map',
  'testimonials',
  'final_cta',
  'text_and_image',
  'image_gallery',
  'services_grid',
  'cards_grid',
  'statistics',
  'faq',
  'cta',
  'contact_form',
  'video',
  'rich_text',
  'custom_html',
];

const sectionImageSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true, default: '' },
    mobileUrl: { type: String, trim: true, default: '' },
    alt: { type: String, trim: true, default: '' },
    title: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const sectionButtonSchema = new mongoose.Schema(
  {
    text: { type: String, trim: true, default: '' },
    url: { type: String, trim: true, default: '' },
    variant: { type: String, enum: ['primary', 'dark', 'outline-dark', 'outline-light'], default: 'dark' },
    action: { type: String, enum: ['link', 'booking_modal', 'scroll'], default: 'link' },
  },
  { _id: false }
);

const pageSectionSchema = new mongoose.Schema(
  {
    sectionKey: { type: String, required: true, trim: true },
    type: { type: String, enum: SECTION_TYPES, required: true },
    eyebrow: { type: String, trim: true, default: '' },
    heading: { type: String, trim: true, default: '' },
    headingAccent: { type: String, trim: true, default: '' },
    subheading: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    richText: { type: String, default: '' },
    customHtml: { type: String, default: '' },
    images: { type: [sectionImageSchema], default: [] },
    buttons: { type: [sectionButtonSchema], default: [] },
    items: { type: [mongoose.Schema.Types.Mixed], default: [] },
    backgroundImage: { type: String, trim: true, default: '' },
    backgroundColor: { type: String, trim: true, default: '' },
    surface: {
      type: String,
      enum: ['surface-ivory', 'surface-sage', 'surface-dark', 'surface-dark-alt', 'custom'],
      default: 'surface-ivory',
    },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    seoContent: { type: String, default: '' },
  },
  { _id: true }
);

const pageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    template: {
      type: String,
      enum: ['home', 'cms', 'about', 'contact', 'insurance', 'for-doctors', 'legal', 'specialties', 'locations', 'doctors', 'blogs', 'assistant', 'book'],
      default: 'cms',
    },
    status: { type: String, enum: ['draft', 'published', 'scheduled'], default: 'published' },
    publishedAt: { type: Date, default: Date.now },
    scheduledAt: { type: Date, default: null },
    isSystemPage: { type: Boolean, default: false },
    sections: { type: [pageSectionSchema], default: [] },
    seo: { type: seoSubSchema, default: () => ({}) },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  },
  { timestamps: true }
);

pageSchema.index({ status: 1, slug: 1 });

export default mongoose.model('Page', pageSchema);
