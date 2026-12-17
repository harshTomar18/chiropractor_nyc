import mongoose from 'mongoose';

export const seoSubSchema = new mongoose.Schema(
  {
    metaTitle: { type: String, trim: true, default: '' },
    metaDescription: { type: String, trim: true, default: '' },
    metaKeywords: { type: [String], default: [] },
    canonicalUrl: { type: String, trim: true, default: '' },
    robotsIndex: { type: Boolean, default: true },
    robotsFollow: { type: Boolean, default: true },
    ogTitle: { type: String, trim: true, default: '' },
    ogDescription: { type: String, trim: true, default: '' },
    ogImage: { type: String, trim: true, default: '' },
    ogUrl: { type: String, trim: true, default: '' },
    twitterTitle: { type: String, trim: true, default: '' },
    twitterDescription: { type: String, trim: true, default: '' },
    twitterImage: { type: String, trim: true, default: '' },
    twitterCard: {
      type: String,
      enum: ['summary', 'summary_large_image'],
      default: 'summary_large_image',
    },
    focusKeyword: { type: String, trim: true, default: '' },
    additionalKeywords: { type: [String], default: [] },
    customSchema: { type: String, default: '' },
    breadcrumbSchema: { type: Boolean, default: true },
    faqSchema: { type: Boolean, default: false },
    localBusinessSchema: { type: Boolean, default: false },
    medicalClinicSchema: { type: Boolean, default: false },
    articleSchema: { type: Boolean, default: false },
  },
  { _id: false }
);
