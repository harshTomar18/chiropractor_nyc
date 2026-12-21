import mongoose from 'mongoose';
import { seoSubSchema } from './SeoSchema.js';

const blogSectionSchema = new mongoose.Schema(
  {
    heading: { type: String, trim: true, default: '' },
    body: { type: String, default: '' },
    image: { type: String, trim: true, default: '' },
    imageAlt: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const blogPostSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true },
    excerpt: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'Spine Care' },
    conditions: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    author: { type: String, trim: true, default: '' },
    authorName: { type: String, trim: true, default: 'Chiropractor NYC Editorial Team' },
    authorRole: { type: String, trim: true, default: 'Clinical Specialist' },
    date: { type: String, trim: true, default: '' },
    readTime: { type: String, trim: true, default: '5 min read' },
    image: { type: String, trim: true, default: '' },
    featuredImage: { type: String, trim: true, default: '' },
    imageAlt: { type: String, trim: true, default: '' },
    intro: { type: String, default: '' },
    highlights: { type: [String], default: [] },
    conditionsHeading: { type: String, trim: true, default: '' },
    conditionsIntro: { type: String, trim: true, default: '' },
    benefitsHeading: { type: String, trim: true, default: '' },
    ctaHeading: { type: String, trim: true, default: '' },
    ctaDescription: { type: String, trim: true, default: '' },
    ctaButtonText: { type: String, trim: true, default: '' },
    ctaButtonUrl: { type: String, trim: true, default: '' },
    content: { type: String, default: '' },
    sections: { type: [blogSectionSchema], default: [] },
    relatedSlugs: { type: [String], default: [] },
    status: { type: String, enum: ['draft', 'published', 'scheduled'], default: 'published' },
    publishedAt: { type: Date, default: Date.now },
    scheduledAt: { type: Date, default: null },
    seo: { type: seoSubSchema, default: () => ({ articleSchema: true }) },
  },
  { timestamps: true }
);

blogPostSchema.index({ status: 1, publishedAt: -1 });
blogPostSchema.index({ category: 1, tags: 1 });

export default mongoose.model('BlogPost', blogPostSchema);
