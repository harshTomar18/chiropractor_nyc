import mongoose from 'mongoose';

const contactInquirySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Please enter a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    inquiryType: {
      type: String,
      enum: ['contact', 'appointment', 'service', 'insurance'],
      default: 'contact',
    },
    clinicSlug: {
      type: String,
      default: 'midtown-manhattan',
      trim: true,
    },
    conditions: {
      type: [String],
      default: [],
    },
    message: {
      type: String,
      required: [true, 'Inquiry message is required'],
      trim: true,
      maxlength: [3000, 'Message cannot exceed 3000 characters'],
    },
    status: {
      type: String,
      enum: ['new', 'reviewed', 'in-progress', 'resolved'],
      default: 'new',
    },
    sourcePage: {
      type: String,
      trim: true,
      default: '',
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
    adminNotes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

export default mongoose.model('ContactInquiry', contactInquirySchema);
