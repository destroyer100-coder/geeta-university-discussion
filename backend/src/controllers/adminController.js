import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Community } from '../models/Community.js';
import { CommunityMember } from '../models/CommunityMember.js';
import { Post } from '../models/Post.js';
import { Comment } from '../models/Comment.js';
import { Report } from '../models/Report.js';
import { Event } from '../models/Event.js';
import { Notification } from '../models/Notification.js';
import { AuditLog } from '../models/AuditLog.js';
import { AdminRequest } from '../models/AdminRequest.js';
import { PlatformConfig, DEFAULT_COMMUNITY_RULES } from '../models/PlatformConfig.js';
import { AUDIT_ACTIONS, CONTENT_STATUS, USER_ROLES } from '../constants/index.js';

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

const logAdminAction = async (req, action, targetType, targetId, details = {}, community = null) => {
  await AuditLog.create({
    actor: req.user._id,
    action,
    targetType,
    targetId: String(targetId),
    community,
    details,
    ip: req.ip || '',
  });
};

const getOrCreatePlatformConfig = async () => {
  let config = await PlatformConfig.findOne({ key: 'global' });
  if (!config) {
    config = await PlatformConfig.create({
      key: 'global',
      communityRules: DEFAULT_COMMUNITY_RULES,
    });
  }
  return config;
};

export const getPlatformPublicConfig = async (_req, res, next) => {
  try {
    const config = await getOrCreatePlatformConfig();
    return res.json({
      success: true,
      data: {
        announcementEnabled: Boolean(config.announcementEnabled && config.announcementText),
        announcementTitle: config.announcementTitle || '',
        announcementText: config.announcementText || '',
        announcementTone: config.announcementTone || 'info',
        communityRules:
          Array.isArray(config.communityRules) && config.communityRules.length > 0
            ? config.communityRules
            : DEFAULT_COMMUNITY_RULES,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminOverview = async (_req, res, next) => {
  try {
    const [
      totalUsers,
      studentCount,
      facultyCount,
      adminCount,
      suspendedUsers,
      deletedUsers,
      totalCommunities,
      archivedCommunities,
      totalPosts,
      pendingReports,
      pendingRequests,
      totalEvents,
      recentAuditLogs,
    ] = await Promise.all([
      User.countDocuments({ isDeleted: { $ne: true } }),
      User.countDocuments({ isDeleted: { $ne: true }, role: 'student' }),
      User.countDocuments({ isDeleted: { $ne: true }, role: 'faculty' }),
      User.countDocuments({ isDeleted: { $ne: true }, role: 'admin' }),
      User.countDocuments({ isDeleted: { $ne: true }, isSuspended: true }),
      User.countDocuments({ isDeleted: true }),
      Community.countDocuments({ isArchived: { $ne: true } }),
      Community.countDocuments({ isArchived: true }),
      Post.countDocuments({ status: { $ne: CONTENT_STATUS.DELETED } }),
      Report.countDocuments({ status: 'pending' }),
      AdminRequest.countDocuments({ status: 'pending' }),
      Event.countDocuments({}),
      AuditLog.find({})
        .populate('actor', 'name email role')
        .populate('community', 'name slug')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    return res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          studentCount,
          facultyCount,
          adminCount,
          suspendedUsers,
          deletedUsers,
          totalCommunities,
          archivedCommunities,
          totalPosts,
          pendingReports,
          pendingRequests,
          totalEvents,
        },
        recentAuditLogs,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminUsers = async (req, res, next) => {
  try {
    const { search = '', role = 'all', status = 'active' } = req.query;
    const query = {};

    if (status === 'active') {
      query.isDeleted = { $ne: true };
      query.isSuspended = { $ne: true };
    } else if (status === 'suspended') {
      query.isDeleted = { $ne: true };
      query.isSuspended = true;
    } else if (status === 'deleted') {
      query.isDeleted = true;
    }

    if (role && role !== 'all' && Object.values(USER_ROLES).includes(role)) {
      query.role = role;
    }

    const term = String(search || '').trim();
    if (term) {
      const regex = new RegExp(escapeRegex(term), 'i');
      query.$or = [{ name: regex }, { email: regex }, { department: regex }];
    }

    const users = await User.find(query)
      .select('name email role department year verified isSuspended suspendedReason suspendedAt isDeleted deletedAt avatar createdAt +passwordHash +googleId')
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();

    const formattedUsers = users.map(({ passwordHash, googleId, ...rest }) => ({
      ...rest,
      hasPassword: Boolean(passwordHash),
      hasGoogle: Boolean(googleId),
    }));

    return res.json({ success: true, data: formattedUsers });
  } catch (error) {
    next(error);
  }
};

export const createAdminUser = async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const role = Object.values(USER_ROLES).includes(req.body?.role) ? req.body.role : 'student';
    const department = String(req.body?.department || 'Computer Science & Engineering').trim();
    const year = String(req.body?.year || '1st Year').trim();

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({ success: false, message: 'Name must be between 2 and 100 characters.' });
    }
    if (!isEmail(email)) {
      return res.status(400).json({ success: false, message: 'A valid email address is required.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, message: 'Temporary password must be between 8 and 128 characters.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await User.create({
      name,
      email,
      passwordHash,
      role,
      department,
      year,
      verified: true,
      emailVerifiedAt: new Date(),
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
    });

    await logAdminAction(req, AUDIT_ACTIONS.ADMIN_CREATE_USER, 'user', created._id, {
      email,
      role,
    });

    return res.status(201).json({
      success: true,
      message: 'User account created.',
      data: {
        _id: created._id,
        name: created.name,
        email: created.email,
        role: created.role,
        department: created.department,
        year: created.year,
        verified: created.verified,
        isSuspended: created.isSuspended,
        isDeleted: created.isDeleted,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateAdminUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const target = await User.findById(id).select('+passwordHash');
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isSelf = target._id.toString() === req.user._id.toString();
    const {
      name,
      email,
      role,
      department,
      year,
      verified,
      newPassword,
      isSuspended,
      suspendedReason,
      restoreDeleted,
    } = req.body || {};

    if (isSelf && role && role !== 'admin') {
      return res.status(400).json({ success: false, message: 'You cannot demote your own admin role.' });
    }
    if (isSelf && isSuspended === true) {
      return res.status(400).json({ success: false, message: 'You cannot suspend your own account.' });
    }

    const changes = {};

    if (typeof name === 'string' && name.trim().length >= 2) {
      target.name = name.trim().slice(0, 100);
      changes.name = target.name;
    }

    if (typeof email === 'string' && email.trim()) {
      const normalized = email.trim().toLowerCase();
      if (!isEmail(normalized)) {
        return res.status(400).json({ success: false, message: 'Invalid email address format.' });
      }
      if (normalized !== target.email) {
        const collision = await User.findOne({ email: normalized, _id: { $ne: target._id } });
        if (collision) {
          return res.status(409).json({ success: false, message: 'Another account already uses this email.' });
        }
        changes.previousEmail = target.email;
        target.email = normalized;
        changes.email = normalized;
      }
    }

    if (role && Object.values(USER_ROLES).includes(role) && role !== target.role) {
      changes.previousRole = target.role;
      target.role = role;
      changes.role = role;
    }

    if (typeof department === 'string' && department.trim()) {
      target.department = department.trim().slice(0, 120);
      changes.department = target.department;
    }

    if (typeof year === 'string' && year.trim()) {
      target.year = year.trim().slice(0, 40);
      changes.year = target.year;
    }

    if (typeof verified === 'boolean') {
      target.verified = verified;
      if (verified && !target.emailVerifiedAt) {
        target.emailVerifiedAt = new Date();
      }
      changes.verified = verified;
    }

    if (typeof newPassword === 'string' && newPassword.trim()) {
      if (newPassword.length < 8 || newPassword.length > 128) {
        return res.status(400).json({
          success: false,
          message: 'New password must be between 8 and 128 characters.',
        });
      }
      target.passwordHash = await bcrypt.hash(newPassword, 12);
      changes.passwordReset = true;
    }

    let action = AUDIT_ACTIONS.ADMIN_UPDATE_USER;

    if (typeof isSuspended === 'boolean' && isSuspended !== target.isSuspended) {
      target.isSuspended = isSuspended;
      if (isSuspended) {
        target.suspendedReason = String(suspendedReason || 'Policy violation').trim().slice(0, 300);
        target.suspendedAt = new Date();
        target.suspendedBy = req.user._id;
        action = AUDIT_ACTIONS.SUSPEND_USER;
        changes.suspendedReason = target.suspendedReason;
      } else {
        target.suspendedReason = '';
        target.suspendedAt = null;
        target.suspendedBy = null;
        action = AUDIT_ACTIONS.UNSUSPEND_USER;
      }
    }

    if (restoreDeleted === true && target.isDeleted) {
      target.isDeleted = false;
      target.deletedAt = null;
      action = AUDIT_ACTIONS.RESTORE_USER;
      changes.restored = true;
    }

    await target.save();
    await logAdminAction(req, action, 'user', target._id, changes);

    return res.json({
      success: true,
      message: 'User updated successfully.',
      data: {
        _id: target._id,
        name: target.name,
        email: target.email,
        role: target.role,
        department: target.department,
        year: target.year,
        verified: target.verified,
        isSuspended: target.isSuspended,
        suspendedReason: target.suspendedReason,
        isDeleted: target.isDeleted,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminRequests = async (req, res, next) => {
  try {
    const { status = 'all' } = req.query;
    const query = status !== 'all' ? { status } : {};
    const requests = await AdminRequest.find(query)
      .populate('user', 'name email role department year')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return res.json({ success: true, data: requests });
  } catch (error) {
    next(error);
  }
};

export const reviewAdminRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminNote = '', applyRequestedChange = false } = req.body || {};
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }

    const requestDoc = await AdminRequest.findById(id);
    if (!requestDoc) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    if (status === 'approved' && applyRequestedChange && requestDoc.user) {
      const targetUser = await User.findById(requestDoc.user);
      if (targetUser && !targetUser.isDeleted) {
        if (requestDoc.type === 'email_change' && isEmail(requestDoc.requestedValue)) {
          const newEmail = requestDoc.requestedValue.trim().toLowerCase();
          const conflict = await User.findOne({ email: newEmail, _id: { $ne: targetUser._id } });
          if (conflict) {
            return res.status(409).json({
              success: false,
              message: `Cannot auto-apply: ${newEmail} is already taken by another user.`,
            });
          }
          targetUser.email = newEmail;
          await targetUser.save();
        } else if (
          requestDoc.type === 'role_upgrade' &&
          ['student', 'faculty'].includes(requestDoc.requestedValue)
        ) {
          targetUser.role = requestDoc.requestedValue;
          await targetUser.save();
        }
      }
    }

    requestDoc.status = status;
    requestDoc.adminNote = String(adminNote || '').trim().slice(0, 500);
    requestDoc.reviewedBy = req.user._id;
    requestDoc.reviewedAt = new Date();
    await requestDoc.save();

    if (requestDoc.user) {
      await Notification.create({
        user: requestDoc.user,
        type: status === 'approved' ? 'request_approved' : 'request_rejected',
        actor: req.user._id,
        target: { modelType: 'AdminRequest', id: requestDoc._id.toString(), title: requestDoc.type },
        message:
          status === 'approved'
            ? `Your ${requestDoc.type.replace('_', ' ')} request was approved by Platform Admin.${requestDoc.adminNote ? ` Note: ${requestDoc.adminNote}` : ''}`
            : `Your ${requestDoc.type.replace('_', ' ')} request was declined.${requestDoc.adminNote ? ` Note: ${requestDoc.adminNote}` : ''}`,
      });
    }

    await logAdminAction(req, AUDIT_ACTIONS.REVIEW_ADMIN_REQUEST, 'admin_request', requestDoc._id, {
      status,
      type: requestDoc.type,
      applyRequestedChange: Boolean(applyRequestedChange),
    });

    return res.json({ success: true, message: `Request ${status}.`, data: requestDoc });
  } catch (error) {
    next(error);
  }
};

export const getAdminCommunities = async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const query = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ name: regex }, { category: regex }, { slug: regex }];
    }

    const communities = await Community.find(query)
      .populate('owner', 'name email role')
      .populate('moderators', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, data: communities });
  } catch (error) {
    next(error);
  }
};

export const transferCommunityOwner = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newOwnerId } = req.body || {};

    const [community, newOwner] = await Promise.all([
      Community.findById(id),
      User.findById(newOwnerId),
    ]);

    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }
    if (!newOwner || newOwner.isDeleted) {
      return res.status(404).json({ success: false, message: 'Selected user not found or deleted.' });
    }

    const previousOwnerId = community.owner?.toString();
    if (previousOwnerId === newOwner._id.toString()) {
      return res.json({ success: true, message: 'User is already the community owner.', data: community });
    }

    community.owner = newOwner._id;
    community.moderators = (community.moderators || []).filter(
      (modId) => modId.toString() !== newOwner._id.toString()
    );
    await community.save();

    if (previousOwnerId) {
      await CommunityMember.findOneAndUpdate(
        { community: community._id, user: previousOwnerId },
        { $set: { role: 'member', status: 'active' } }
      );
    }

    const existingMember = await CommunityMember.findOne({
      community: community._id,
      user: newOwner._id,
    });
    if (existingMember) {
      const wasActive = existingMember.status === 'active';
      existingMember.role = 'owner';
      existingMember.status = 'active';
      await existingMember.save();
      if (!wasActive) {
        await Community.findByIdAndUpdate(community._id, { $inc: { memberCount: 1 } });
      }
    } else {
      await CommunityMember.create({
        community: community._id,
        user: newOwner._id,
        role: 'owner',
        status: 'active',
      });
      await Community.findByIdAndUpdate(community._id, { $inc: { memberCount: 1 } });
    }

    await logAdminAction(
      req,
      AUDIT_ACTIONS.TRANSFER_OWNERSHIP,
      'community',
      community._id,
      { previousOwnerId, newOwnerId: newOwner._id.toString(), newOwnerEmail: newOwner.email },
      community._id
    );

    const updated = await Community.findById(community._id).populate('owner', 'name email role');
    return res.json({
      success: true,
      message: `Community owner changed to ${newOwner.name}.`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleCommunityArchive = async (req, res, next) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    community.isArchived = !community.isArchived;
    community.archivedAt = community.isArchived ? new Date() : null;
    await community.save();

    await logAdminAction(
      req,
      AUDIT_ACTIONS.ARCHIVE_COMMUNITY,
      'community',
      community._id,
      { isArchived: community.isArchived, name: community.name },
      community._id
    );

    return res.json({
      success: true,
      message: community.isArchived ? 'Community archived.' : 'Community restored.',
      data: community,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAdminCommunity = async (req, res, next) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    await Promise.all([
      CommunityMember.deleteMany({ community: community._id }),
      Post.updateMany(
        { community: community._id },
        { $set: { status: CONTENT_STATUS.DELETED } }
      ),
      Event.deleteMany({ community: community._id }),
      Community.findByIdAndDelete(community._id),
    ]);

    await logAdminAction(req, AUDIT_ACTIONS.DELETE_COMMUNITY, 'community', community._id, {
      name: community.name,
    });

    return res.json({ success: true, message: `Community "${community.name}" deleted.` });
  } catch (error) {
    next(error);
  }
};

export const getAdminPosts = async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const query = { status: { $ne: CONTENT_STATUS.DELETED } };
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ title: regex }, { body: regex }];
    }

    const posts = await Post.find(query)
      .populate('author', 'name email role')
      .populate('community', 'name slug')
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();

    return res.json({ success: true, data: posts });
  } catch (error) {
    next(error);
  }
};

export const moderateAdminPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    const { action } = req.body || {};
    if (action === 'toggle_pin') {
      post.isPinned = !post.isPinned;
      post.pinnedAt = post.isPinned ? new Date() : null;
      post.pinnedBy = post.isPinned ? req.user._id : null;
      await post.save();
      await logAdminAction(
        req,
        post.isPinned ? AUDIT_ACTIONS.PIN_POST : AUDIT_ACTIONS.UNPIN_POST,
        'post',
        post._id,
        { title: post.title },
        post.community
      );
    } else if (action === 'toggle_lock') {
      const locking = post.status !== CONTENT_STATUS.LOCKED;
      post.status = locking ? CONTENT_STATUS.LOCKED : CONTENT_STATUS.PUBLISHED;
      post.allowComments = !locking;
      await post.save();
      await logAdminAction(
        req,
        locking ? AUDIT_ACTIONS.LOCK_POST : AUDIT_ACTIONS.UNLOCK_POST,
        'post',
        post._id,
        { title: post.title },
        post.community
      );
    } else if (action === 'delete') {
      post.status = CONTENT_STATUS.DELETED;
      await post.save();
      await logAdminAction(
        req,
        AUDIT_ACTIONS.DELETE_POST,
        'post',
        post._id,
        { title: post.title },
        post.community
      );
    } else {
      return res.status(400).json({ success: false, message: 'Invalid moderation action.' });
    }

    return res.json({ success: true, message: 'Post updated.', data: post });
  } catch (error) {
    next(error);
  }
};

export const getAdminReports = async (req, res, next) => {
  try {
    const { status = 'all' } = req.query;
    const query = status !== 'all' ? { status } : {};
    const reports = await Report.find(query)
      .populate('reporter', 'name email')
      .populate('reviewedBy', 'name email')
      .populate('community', 'name slug')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({ success: true, data: reports });
  } catch (error) {
    next(error);
  }
};

export const resolveAdminReport = async (req, res, next) => {
  try {
    const { status, targetAction = 'none' } = req.body || {};
    if (!['resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be resolved or dismissed.' });
    }

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    if (status === 'resolved' && targetAction !== 'none') {
      if (report.targetType === 'post') {
        if (targetAction === 'delete') {
          await Post.findByIdAndUpdate(report.targetId, { $set: { status: CONTENT_STATUS.DELETED } });
        } else if (targetAction === 'lock') {
          await Post.findByIdAndUpdate(report.targetId, {
            $set: { status: CONTENT_STATUS.LOCKED, allowComments: false },
          });
        }
      } else if (report.targetType === 'comment' && targetAction === 'delete') {
        await Comment.findByIdAndUpdate(report.targetId, { $set: { status: CONTENT_STATUS.DELETED } });
      }
    }

    report.status = status;
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();
    await report.save();

    await logAdminAction(
      req,
      AUDIT_ACTIONS.RESOLVE_REPORT,
      'report',
      report._id,
      { status, targetAction, targetType: report.targetType, targetId: report.targetId },
      report.community
    );

    return res.json({ success: true, message: `Report ${status}.`, data: report });
  } catch (error) {
    next(error);
  }
};

export const getAdminEvents = async (_req, res, next) => {
  try {
    const events = await Event.find({})
      .populate('community', 'name slug')
      .populate('organizer', 'name email')
      .sort({ date: -1 })
      .limit(100)
      .lean();
    return res.json({ success: true, data: events });
  } catch (error) {
    next(error);
  }
};

export const deleteAdminEvent = async (req, res, next) => {
  try {
    const ev = await Event.findByIdAndDelete(req.params.id);
    if (!ev) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    await logAdminAction(
      req,
      AUDIT_ACTIONS.DELETE_EVENT,
      'event',
      ev._id,
      { title: ev.title },
      ev.community
    );

    return res.json({ success: true, message: `Event "${ev.title}" deleted.` });
  } catch (error) {
    next(error);
  }
};

export const broadcastNotification = async (req, res, next) => {
  try {
    const message = String(req.body?.message || '').trim();
    const audience = ['all', 'student', 'faculty'].includes(req.body?.audience)
      ? req.body.audience
      : 'all';
    const title = String(req.body?.title || 'Platform Announcement').trim().slice(0, 120);

    if (message.length < 5 || message.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Broadcast message must be between 5 and 500 characters.',
      });
    }

    const userFilter = { isDeleted: { $ne: true }, isSuspended: { $ne: true } };
    if (audience !== 'all') {
      userFilter.role = audience;
    }

    const recipients = await User.find(userFilter).select('_id').lean();
    if (recipients.length > 0) {
      await Notification.insertMany(
        recipients.map((r) => ({
          user: r._id,
          type: 'announcement',
          actor: req.user._id,
          target: { modelType: 'Platform', id: 'broadcast', title },
          message: `${title}: ${message}`,
        }))
      );
    }

    await logAdminAction(req, AUDIT_ACTIONS.BROADCAST_NOTIFICATION, 'platform', 'broadcast', {
      audience,
      recipientCount: recipients.length,
      title,
    });

    return res.json({
      success: true,
      message: `Broadcast sent to ${recipients.length} user(s).`,
      data: { recipientCount: recipients.length },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminAuditLogs = async (req, res, next) => {
  try {
    const { action = 'all', targetType = 'all' } = req.query;
    const query = {};
    if (action !== 'all') query.action = action;
    if (targetType !== 'all') query.targetType = targetType;

    const logs = await AuditLog.find(query)
      .populate('actor', 'name email role')
      .populate('community', 'name slug')
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();

    return res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
};

export const getAdminConfig = async (_req, res, next) => {
  try {
    const config = await getOrCreatePlatformConfig();
    return res.json({ success: true, data: config });
  } catch (error) {
    next(error);
  }
};

export const updateAdminConfig = async (req, res, next) => {
  try {
    const config = await getOrCreatePlatformConfig();
    const {
      announcementEnabled,
      announcementTitle,
      announcementText,
      announcementTone,
      communityRules,
    } = req.body || {};

    if (typeof announcementEnabled === 'boolean') config.announcementEnabled = announcementEnabled;
    if (typeof announcementTitle === 'string') config.announcementTitle = announcementTitle.trim().slice(0, 140);
    if (typeof announcementText === 'string') config.announcementText = announcementText.trim().slice(0, 500);
    if (['info', 'success', 'warning'].includes(announcementTone)) {
      config.announcementTone = announcementTone;
    }
    if (Array.isArray(communityRules)) {
      const cleaned = communityRules
        .map((r) => String(r || '').trim())
        .filter(Boolean)
        .slice(0, 20);
      if (cleaned.length > 0) {
        config.communityRules = cleaned;
      }
    }
    config.updatedBy = req.user._id;
    await config.save();

    await logAdminAction(req, AUDIT_ACTIONS.UPDATE_PLATFORM_CONFIG, 'platform', 'global', {
      announcementEnabled: config.announcementEnabled,
      rulesCount: config.communityRules.length,
    });

    return res.json({ success: true, message: 'Platform configuration updated.', data: config });
  } catch (error) {
    next(error);
  }
};
