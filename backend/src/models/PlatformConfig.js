import mongoose from 'mongoose';

export const DEFAULT_COMMUNITY_RULES = [
  'Maintain respectful academic discourse across all departments and clubs.',
  'Only attach approved study files (PDF, DOC, DOCX, ZIP up to 10 MB) or verified images.',
  'Do not share copyrighted exam leaks, spam, or personal contact details publicly.',
  'Community moderators and faculty heads enforce community-specific posting policies.',
];

const platformConfigSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    announcementEnabled: { type: Boolean, default: false },
    announcementTitle: { type: String, trim: true, maxlength: 140, default: '' },
    announcementText: { type: String, trim: true, maxlength: 500, default: '' },
    announcementTone: {
      type: String,
      enum: ['info', 'success', 'warning'],
      default: 'info',
    },
    communityRules: {
      type: [String],
      default: DEFAULT_COMMUNITY_RULES,
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const PlatformConfig = mongoose.model('PlatformConfig', platformConfigSchema);
