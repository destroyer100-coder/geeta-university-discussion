import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { UPLOAD_DIR } from '../config/env.js';
import { sanitizeFileName } from '../config/storage.js';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let subfolder = 'files';
    if (file.mimetype.startsWith('image/')) {
      subfolder = 'images';
    } else if (file.mimetype.startsWith('video/')) {
      subfolder = 'videos';
    }
    cb(null, path.join(UPLOAD_DIR, subfolder));
  },
  filename: (req, file, cb) => {
    const cleanName = sanitizeFileName(file.originalname);
    const ext = path.extname(cleanName).toLowerCase();
    const ownerId = req.user?._id?.toString();

    if (!/^[a-f0-9]{24}$/i.test(ownerId || '') || !ext) {
      return cb(new Error('Authenticated uploader and a valid file extension are required.'));
    }

    // A server-generated, owner-bound storage key allows createPost to reject
    // another user's staged upload without trusting client-provided metadata.
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    cb(null, `u-${ownerId}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = {
    '.jpg': ['image/jpeg'],
    '.jpeg': ['image/jpeg'],
    '.png': ['image/png'],
    '.gif': ['image/gif'],
    '.webp': ['image/webp'],
    '.pdf': ['application/pdf'],
    '.doc': ['application/msword'],
    '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    '.zip': ['application/zip', 'application/x-zip-compressed', 'multipart/x-zip'],
  };

  const ext = path.extname(file.originalname).toLowerCase();
  const allowedMimes = allowedTypes[ext];

  if (
    !allowedMimes ||
    !allowedMimes.includes(file.mimetype) ||
    file.mimetype.startsWith('video/') ||
    file.mimetype.startsWith('audio/')
  ) {
    const err = new Error(
      'Only PDF, DOC, DOCX, ZIP, and image files up to 10 MB are allowed (video and audio are not permitted).'
    );
    err.statusCode = 400;
    return cb(err, false);
  }

  cb(null, true);
};

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per file (matches frontend upload limit)
    files: 5,
    fields: 20,
    parts: 25,
    fieldNameSize: 100,
    fieldSize: 64 * 1024,
    // Supported by the patched Multer 2.2+ line; keep multipart field parsing bounded.
    fieldNestingDepth: 5,
    fieldArrayIndexLimit: 10,
  },
});
