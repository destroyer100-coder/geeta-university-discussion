import express from 'express';
import {
  getUsers,
  getUserProfile,
  updateProfile,
  uploadAvatar,
  serveAvatar,
  getSavedPosts,
  toggleFollow,
  blockUser,
  unblockUser,
  muteUser,
  unmuteUser,
  getMyRestrictions,
  deleteMyAccount,
  getMyAdminRequests,
  createMyAdminRequest,
} from '../controllers/userController.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimit.js';

const router = express.Router();

router.get('/', optionalAuth, getUsers);
router.get('/saved', authenticate, getSavedPosts);
router.get('/me/restrictions', authenticate, getMyRestrictions);
router.get('/me/admin-requests', authenticate, getMyAdminRequests);
router.post('/me/admin-requests', authenticate, createMyAdminRequest);
router.post('/follow', authenticate, toggleFollow);
router.patch('/profile', authenticate, updateProfile);
router.post('/avatar', authenticate, uploadLimiter, uploadMiddleware.single('avatar'), uploadAvatar);
router.get('/avatar/:filename', serveAvatar);
router.delete('/me', authenticate, deleteMyAccount);

// Block & Mute actions (Point 14 & 18)
router.post('/:id/block', authenticate, blockUser);
router.delete('/:id/block', authenticate, unblockUser);
router.post('/:id/mute', authenticate, muteUser);
router.delete('/:id/mute', authenticate, unmuteUser);

router.get('/:id', optionalAuth, getUserProfile);

export default router;
