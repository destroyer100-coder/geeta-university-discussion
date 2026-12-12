import mongoose from 'mongoose';
import { Message } from '../models/Message.js';
import { Conversation } from '../models/Conversation.js';
import { User } from '../models/User.js';
import { Follow } from '../models/Follow.js';
import { Block } from '../models/Block.js';
import { permissionService } from '../services/permissionService.js';
import { maskAdminUser } from '../utils/maskAdmin.js';
import { emitToUser } from '../config/socket.js';
import { ERROR_CODES } from '../constants/index.js';

export const getConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const myIdStr = userId.toString();

    // Find all conversations involving this user where user hasn't deleted the conversation
    const conversations = await Conversation.find({
      participants: userId,
      deletedBy: { $ne: userId },
    })
      .populate('participants', 'name avatar department role isDeleted')
      .sort({ lastMessageAt: -1 })
      .lean();

    const seenPeerIds = new Set();
    const formattedRaw = await Promise.all(
      conversations.map(async (conv) => {
        const otherUser = (conv.participants || []).find(
          (p) => p && p._id && p._id.toString() !== myIdStr
        );
        if (!otherUser || otherUser.isDeleted) return null;

        const peerIdStr = otherUser._id.toString();
        seenPeerIds.add(peerIdStr);

        // Count unread messages in this conversation for current user
        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          receiver: userId,
          read: false,
          deletedFor: { $ne: userId },
        });

        return {
          _id: conv._id,
          user: maskAdminUser(otherUser),
          lastMessage: conv.lastMessage,
          lastMessageAt: conv.lastMessageAt,
          unreadCount,
        };
      })
    );

    const formatted = formattedRaw.filter(Boolean);

    // Recover any direct messages whose Conversation doc is missing
    const recentMsgs = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }],
      deletedFor: { $ne: userId },
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const missingPeerLatest = new Map();
    for (const msg of recentMsgs) {
      const peerId =
        msg.sender?.toString() === myIdStr ? msg.receiver?.toString() : msg.sender?.toString();
      if (peerId && peerId !== myIdStr && !seenPeerIds.has(peerId) && !missingPeerLatest.has(peerId)) {
        missingPeerLatest.set(peerId, msg);
      }
    }

    if (missingPeerLatest.size > 0) {
      const peers = await User.find({
        _id: { $in: Array.from(missingPeerLatest.keys()) },
        isDeleted: { $ne: true },
      })
        .select('name avatar department role')
        .lean();

      for (const peer of peers) {
        const msg = missingPeerLatest.get(peer._id.toString());
        if (!msg) continue;
        formatted.push({
          _id: msg.conversation || `msg-${peer._id}`,
          user: maskAdminUser(peer),
          lastMessage: msg.body,
          lastMessageAt: msg.createdAt,
          unreadCount: 0,
        });
      }

      formatted.sort(
        (a, b) => new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime()
      );
    }

    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

export const getContacts = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const myIdStr = userId.toString();

    const [follows, blocks, conversations] = await Promise.all([
      Follow.find({
        targetType: 'user',
        $or: [{ follower: userId }, { targetId: myIdStr }],
      }).lean(),
      Block.find({
        $or: [{ blocker: userId }, { blocked: userId }],
      }).lean(),
      Conversation.find({
        participants: userId,
        deletedBy: { $ne: userId },
      }).select('participants').lean(),
    ]);

    const blockedSet = new Set(
      blocks.map((b) =>
        b.blocker.toString() === myIdStr ? b.blocked.toString() : b.blocker.toString()
      )
    );

    const contactIdSet = new Set();
    follows.forEach((f) => {
      const other =
        f.follower.toString() === myIdStr ? f.targetId?.toString() : f.follower.toString();
      if (other && other !== myIdStr && !blockedSet.has(other)) {
        contactIdSet.add(other);
      }
    });
    conversations.forEach((c) => {
      (c.participants || []).forEach((p) => {
        const pid = p.toString();
        if (pid !== myIdStr && !blockedSet.has(pid)) {
          contactIdSet.add(pid);
        }
      });
    });

    if (contactIdSet.size === 0) {
      return res.json({ success: true, data: [] });
    }

    const contacts = await User.find({
      _id: { $in: Array.from(contactIdSet) },
      isDeleted: { $ne: true },
      isSuspended: { $ne: true },
      role: { $ne: 'admin' },
    })
      .select('name avatar department year role verified')
      .sort({ name: 1 })
      .lean();

    return res.json({ success: true, data: contacts });
  } catch (error) {
    next(error);
  }
};

export const getMessagesWithUser = async (req, res, next) => {
  try {
    const { userId: otherUserId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(otherUserId)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }

    // Find conversation
    const conversation = await Conversation.findOne({
      participants: { $all: [currentUserId, otherUserId] },
    });

    if (!conversation) {
      return res.json({ success: true, data: [] });
    }

    const messages = await Message.find({
      conversation: conversation._id,
      deletedFor: { $ne: currentUserId },
    })
      .populate('sender', 'name avatar role')
      .populate('receiver', 'name avatar role')
      .sort({ createdAt: 1 })
      .lean();

    // Mark unread messages as read
    await Message.updateMany(
      { conversation: conversation._id, receiver: currentUserId, read: false },
      { read: true }
    );

    const maskedMessages = messages.map((msg) => ({
      ...msg,
      sender: maskAdminUser(msg.sender),
      receiver: maskAdminUser(msg.receiver),
    }));

    res.json({ success: true, data: maskedMessages });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const { receiverId, body } = req.body;
    const cleanBody = typeof body === 'string' ? body.trim() : '';
    if (!receiverId || !cleanBody) {
      return res.status(400).json({
        success: false,
        message: 'Receiver and non-empty message body are required.',
        error: { code: ERROR_CODES.VALIDATION_ERROR, message: 'Receiver and body required.' },
      });
    }
    if (cleanBody.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Message cannot exceed 2000 characters.',
      });
    }
    if (!mongoose.Types.ObjectId.isValid(receiverId)) {
      return res.status(400).json({ success: false, message: 'Invalid recipient ID.' });
    }
    if (receiverId.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot send a message to yourself.' });
    }

    const recipient = await User.findById(receiverId).select('isDeleted isSuspended role');
    if (!recipient || recipient.isDeleted || recipient.isSuspended) {
      return res.status(404).json({
        success: false,
        message: 'Recipient account is no longer active.',
      });
    }
    if (recipient.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Platform Admin accounts cannot be messaged directly. Use Contact Platform Admin in Settings or Login.',
      });
    }

    // Check Block restrictions (Point 14 & 18)
    const isBlocked = await permissionService.isBlocked(req.user._id, receiverId);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Unable to deliver message: communication between these accounts is restricted by user block settings.',
        error: { code: ERROR_CODES.FORBIDDEN, message: 'User is blocked.' },
      });
    }

    // Find or create conversation
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, receiverId] },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, receiverId],
        lastMessage: cleanBody,
        lastMessageAt: new Date(),
        deletedBy: [],
      });
    } else {
      conversation.lastMessage = cleanBody;
      conversation.lastMessageAt = new Date();
      // If previously deleted by either user, restore it
      conversation.deletedBy = conversation.deletedBy.filter(
        (id) => id.toString() !== req.user._id.toString()
      );
      await conversation.save();
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      receiver: receiverId,
      body: cleanBody,
      read: false,
      deletedFor: [],
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name avatar role')
      .populate('receiver', 'name avatar role')
      .lean();

    const safeMessage = {
      ...populated,
      sender: maskAdminUser(populated.sender),
      receiver: maskAdminUser(populated.receiver),
    };

    emitToUser(receiverId, 'message:new', safeMessage);
    emitToUser(req.user._id, 'message:new', safeMessage);

    res.status(201).json({
      success: true,
      data: safeMessage,
    });
  } catch (error) {
    next(error);
  }
};

// Delete Message for Me (Point 14)
export const deleteMessageForMe = async (req, res, next) => {
  try {
    const { id } = req.params;
    const message = await Message.findById(id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found.',
        error: { code: ERROR_CODES.NOT_FOUND, message: 'Message not found.' },
      });
    }

    // Verify conversation participant
    const isParticipant =
      message.sender.toString() === req.user._id.toString() ||
      message.receiver.toString() === req.user._id.toString();

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized',
        error: { code: ERROR_CODES.FORBIDDEN, message: 'Unauthorized' },
      });
    }

    await Message.updateOne({ _id: message._id }, { $addToSet: { deletedFor: req.user._id } });

    res.json({ success: true, message: 'Message deleted for you.' });
  } catch (error) {
    next(error);
  }
};

// Delete Message for Everyone (Point 14)
export const deleteMessageForEveryone = async (req, res, next) => {
  try {
    const { id } = req.params;
    const message = await Message.findById(id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found.',
        error: { code: ERROR_CODES.NOT_FOUND, message: 'Message not found.' },
      });
    }

    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the sender can delete a message for everyone.',
        error: { code: ERROR_CODES.FORBIDDEN, message: 'Unauthorized' },
      });
    }

    message.isDeleted = true;
    message.body = '[Message deleted by sender]';
    await message.save();

    const payload = {
      messageId: message._id.toString(),
      conversationId: message.conversation?.toString() || '',
    };
    emitToUser(message.receiver, 'message:deleted', payload);
    emitToUser(message.sender, 'message:deleted', payload);

    res.json({ success: true, message: 'Message deleted for everyone.', data: message });
  } catch (error) {
    next(error);
  }
};
