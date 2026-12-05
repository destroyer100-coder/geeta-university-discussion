import mongoose from 'mongoose';

const adminRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    contactEmail: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    type: {
      type: String,
      enum: ['email_change', 'role_upgrade', 'password_reset', 'other'],
      default: 'other',
    },
    requestedValue: { type: String, trim: true, maxlength: 254, default: '' },
    message: { type: String, trim: true, maxlength: 1000, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    adminNote: { type: String, trim: true, maxlength: 500, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

adminRequestSchema.index({ status: 1, createdAt: -1 });
adminRequestSchema.index({ user: 1, createdAt: -1 });

export const AdminRequest = mongoose.model('AdminRequest', adminRequestSchema);
