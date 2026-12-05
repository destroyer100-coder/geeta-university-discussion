import express from 'express';
import {
  broadcastNotification,
  createAdminUser,
  deleteAdminCommunity,
  deleteAdminEvent,
  getAdminAuditLogs,
  getAdminCommunities,
  getAdminConfig,
  getAdminEvents,
  getAdminOverview,
  getAdminPosts,
  getAdminReports,
  getAdminRequests,
  getAdminUsers,
  moderateAdminPost,
  resolveAdminReport,
  reviewAdminRequest,
  toggleCommunityArchive,
  transferCommunityOwner,
  updateAdminConfig,
  updateAdminUser,
} from '../controllers/adminController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get('/overview', getAdminOverview);

router.get('/users', getAdminUsers);
router.post('/users', createAdminUser);
router.patch('/users/:id', updateAdminUser);

router.get('/requests', getAdminRequests);
router.patch('/requests/:id', reviewAdminRequest);

router.get('/communities', getAdminCommunities);
router.patch('/communities/:id/owner', transferCommunityOwner);
router.patch('/communities/:id/archive', toggleCommunityArchive);
router.delete('/communities/:id', deleteAdminCommunity);

router.get('/posts', getAdminPosts);
router.patch('/posts/:id', moderateAdminPost);

router.get('/reports', getAdminReports);
router.patch('/reports/:id', resolveAdminReport);

router.get('/events', getAdminEvents);
router.delete('/events/:id', deleteAdminEvent);

router.post('/broadcast', broadcastNotification);
router.get('/audit-logs', getAdminAuditLogs);

router.get('/config', getAdminConfig);
router.patch('/config', updateAdminConfig);

export default router;
