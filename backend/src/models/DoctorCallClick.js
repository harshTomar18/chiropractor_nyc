import mongoose from 'mongoose';

const doctorCallClickSchema = new mongoose.Schema(
  {
    doctorId: { type: String, required: true, trim: true, index: true },
    doctorName: { type: String, trim: true, default: '' },
    contactPhone: { type: String, trim: true, default: '' },
    sourcePage: { type: String, trim: true, default: '/' },
    userAgent: { type: String, trim: true, default: '' },
    formSubmitted: { type: Boolean, default: false },
    patientName: { type: String, trim: true, default: '' },
    patientPhone: { type: String, trim: true, default: '' },
    patientEmail: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

doctorCallClickSchema.index({ createdAt: -1 });

export default mongoose.model('DoctorCallClick', doctorCallClickSchema);
