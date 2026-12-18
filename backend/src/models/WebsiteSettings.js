import mongoose from 'mongoose';
import { seoSubSchema } from './SeoSchema.js';

const navItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    children: {
      type: [
        {
          label: String,
          url: String,
        },
      ],
      default: [],
    },
  },
  { _id: false }
);

const websiteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    siteName: { type: String, default: 'Chiropractor NYC' },
    siteUrl: { type: String, default: 'https://chiropractor-nyc.co' },
    logoUrl: { type: String, default: '/favicon.svg' },
    faviconUrl: { type: String, default: '/favicon.svg' },
    phone: { type: String, default: '(212) 555-0142' },
    email: { type: String, default: 'care@chiropractor-nyc.co' },
    address: { type: String, default: '244 Fifth Avenue, Suite M115, New York, NY 10001' },
    businessHours: { type: String, default: 'Mon–Fri: 8:30 AM – 6:00 PM' },
    socialLinks: {
      instagram: { type: String, default: 'https://www.instagram.com/' },
      facebook: { type: String, default: 'https://www.facebook.com/' },
      linkedin: { type: String, default: '' },
    },
    headerMenus: { type: [navItemSchema], default: [] },
    footerMenus: {
      services: { type: [navItemSchema], default: [] },
      locations: { type: [navItemSchema], default: [] },
      company: { type: [navItemSchema], default: [] },
      legal: { type: [navItemSchema], default: [] },
    },
    defaultSeo: { type: seoSubSchema, default: () => ({}) },
    analyticsIds: {
      ga4: { type: String, default: '' },
      gtm: { type: String, default: '' },
    },
    robotsTxtCustom: { type: String, default: '' },
    llmsTxtCustom: { type: String, default: '' },
    aiEnabled: { type: Boolean, default: true },
    aiExcludedUrls: { type: [String], default: [] },
    aiLastSyncedAt: { type: Date, default: null },
    aiWelcomeMessage: {
      type: String,
      default: 'Hi! Describe your pain, injury, or NYC neighborhood and I will guide you to the right specialist.',
    },
    aiSystemPrompt: { type: String, default: '' },
    aiSuggestedPrompts: {
      type: [String],
      default: [
        'Lower back pain radiating down my leg',
        'Neck stiffness after a car accident',
        'Workers comp doctor near Midtown Manhattan',
      ],
    },
    aiTrainingKnowledge: {
      type: [
        {
          topic: { type: String, trim: true, default: '' },
          keywords: { type: String, trim: true, default: '' },
          relatedCondition: { type: String, trim: true, default: '' },
          guidance: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.model('WebsiteSettings', websiteSettingsSchema);
