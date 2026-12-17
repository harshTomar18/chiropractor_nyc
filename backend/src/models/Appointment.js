import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
    },
    phone: {
      type: String,
      required: [true, '10-digit phone number is required'],
      trim: true,
      match: [/^\d{10}$/, 'Phone number must be exactly 10 digits'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Please enter a valid email address'],
    },
    zipCode: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => !v || /^\d{5,6}$/.test(v),
        message: 'ZIP code must be 5 to 6 digits',
      },
    },
    accidentDate: {
      type: String,
      trim: true,
      default: '',
    },
    hasAttorney: {
      type: String,
      enum: ['yes', 'no', ''],
      default: '',
    },
    conditions: {
      type: [String],
      default: [],
    },
    preferredDate: {
      type: String,
      trim: true,
      default: '',
    },
    preferredTime: {
      type: String,
      trim: true,
      default: '',
    },
    doctorId: {
      type: String,
      trim: true,
      default: '',
    },
    doctorName: {
      type: String,
      trim: true,
      default: '',
    },
    locationSlug: {
      type: String,
      trim: true,
      default: '',
    },
    locationName: {
      type: String,
      trim: true,
      default: '',
    },
    specialtySlug: {
      type: String,
      trim: true,
      default: '',
    },
    specialtyName: {
      type: String,
      trim: true,
      default: '',
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    doctorType: {
      type: String,
      enum: ['internal', 'external'],
      default: 'internal',
    },
    externalPlaceId: {
      type: String,
      trim: true,
      default: '',
    },
    externalDoctorName: {
      type: String,
      trim: true,
      default: '',
    },
    externalDoctorAddress: {
      type: String,
      trim: true,
      default: '',
    },
    externalDoctorPhone: {
      type: String,
      trim: true,
      default: '',
    },
    externalDoctorWebsite: {
      type: String,
      trim: true,
      default: '',
    },
    externalGoogleMapsUrl: {
      type: String,
      trim: true,
      default: '',
    },
    source: {
      type: String,
      enum: ['modal', 'book-page', 'ai-assistant', 'external_google_places'],
      default: 'modal',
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
    status: {
      type: String,
      enum: [
        'pending',
        'confirmed',
        'cancelled',
        'completed',
        'no-show',
        'pending_admin_review',
        'contacted',
        'follow_up_required',
        'accepted',
        'rejected',
        'closed',
      ],
      default: 'pending',
    },
    adminNotes: {
      type: String,
      trim: true,
      default: '',
    },
    followUpLog: {
      type: [
        {
          note: { type: String, trim: true, default: '' },
          by: { type: String, trim: true, default: '' },
          at: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

appointmentSchema.index({ doctorId: 1, preferredDate: 1, preferredTime: 1 });
appointmentSchema.index({ doctorType: 1, status: 1, createdAt: -1 });
appointmentSchema.index({ email: 1, externalPlaceId: 1, preferredDate: 1, preferredTime: 1 });

export default mongoose.model('Appointment', appointmentSchema);
