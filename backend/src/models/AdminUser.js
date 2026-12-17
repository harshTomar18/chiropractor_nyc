import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

export const ADMIN_ROLES = ['super_admin', 'admin', 'editor', 'seo_manager'];

export const DEFAULT_ROLE_PERMISSIONS = {
  super_admin: {
    pages: ['read', 'create', 'update', 'delete', 'publish'],
    media: ['read', 'create', 'update', 'delete'],
    doctors: ['read', 'create', 'update', 'delete'],
    appointments: ['read', 'create', 'update', 'delete'],
    inquiries: ['read', 'update', 'delete'],
    blogs: ['read', 'create', 'update', 'delete', 'publish'],
    locations: ['read', 'create', 'update', 'delete'],
    faqs: ['read', 'create', 'update', 'delete'],
    masterData: ['read', 'create', 'update', 'delete'],
    seo: ['read', 'update'],
    redirects: ['read', 'create', 'update', 'delete'],
    settings: ['read', 'update'],
    users: ['read', 'create', 'update', 'delete'],
  },
  admin: {
    pages: ['read', 'create', 'update', 'delete', 'publish'],
    media: ['read', 'create', 'update', 'delete'],
    doctors: ['read', 'create', 'update', 'delete'],
    appointments: ['read', 'create', 'update', 'delete'],
    inquiries: ['read', 'update', 'delete'],
    blogs: ['read', 'create', 'update', 'delete', 'publish'],
    locations: ['read', 'create', 'update', 'delete'],
    faqs: ['read', 'create', 'update', 'delete'],
    masterData: ['read', 'create', 'update', 'delete'],
    seo: ['read', 'update'],
    redirects: ['read', 'create', 'update', 'delete'],
    settings: ['read', 'update'],
    users: ['read'],
  },
  editor: {
    pages: ['read', 'create', 'update'],
    media: ['read', 'create', 'update'],
    doctors: ['read', 'update'],
    appointments: ['read', 'update'],
    inquiries: ['read', 'update'],
    blogs: ['read', 'create', 'update'],
    locations: ['read', 'update'],
    faqs: ['read', 'create', 'update'],
    masterData: ['read'],
    seo: ['read'],
    redirects: ['read'],
    settings: ['read'],
    users: [],
  },
  seo_manager: {
    pages: ['read', 'update'],
    media: ['read', 'update'],
    doctors: ['read', 'update'],
    appointments: ['read'],
    inquiries: ['read'],
    blogs: ['read', 'update'],
    locations: ['read', 'update'],
    faqs: ['read', 'create', 'update'],
    masterData: ['read'],
    seo: ['read', 'update'],
    redirects: ['read', 'create', 'update', 'delete'],
    settings: ['read', 'update'],
    users: [],
  },
};

const adminUserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ADMIN_ROLES, default: 'editor' },
    permissions: { type: mongoose.Schema.Types.Mixed, default: null },
    isActive: { type: Boolean, default: true },
    refreshTokens: { type: [String], default: [], select: false },
    resetPasswordToken: { type: String, default: null, select: false },
    resetPasswordExpires: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

adminUserSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

adminUserSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

adminUserSchema.methods.getEffectivePermissions = function getEffectivePermissions() {
  return this.permissions || DEFAULT_ROLE_PERMISSIONS[this.role] || {};
};

export default mongoose.model('AdminUser', adminUserSchema);
