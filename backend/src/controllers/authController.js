import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { User } from '../models/User.js';
import { AdminRequest } from '../models/AdminRequest.js';
import {
  ADMIN_EMAILS,
  EMAIL_VERIFICATION_REQUIRED,
  GOOGLE_ALLOWED_DOMAINS,
  GOOGLE_CLIENT_ID,
  JWT_SECRET,
  UNIVERSITY_EMAIL_DOMAINS,
} from '../config/env.js';
import { sendVerificationEmail } from '../services/emailService.js';
import { maskAdminUser } from '../utils/maskAdmin.js';

const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

const EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED';
const GENERIC_RESEND_MESSAGE = 'If the account exists and still needs verification, a verification email will be sent shortly.';

const generateToken = (userId) => jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '30d' });
const normalizeEmail = (email) => String(email || '').trim().toLowerCase();
const hashVerificationToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const createVerificationToken = () => crypto.randomBytes(32).toString('hex');
const isUniversityEmail = (email) => {
  const at = email.lastIndexOf('@');
  if (at < 1) return false;
  const domain = email.slice(at + 1).toLowerCase();
  return UNIVERSITY_EMAIL_DOMAINS.some((allowedDomain) => domain === allowedDomain);
};

const publicUser = (user) => {
  const masked = maskAdminUser(user);
  return {
    _id: masked._id,
    name: masked.name,
    email: masked.email,
    role: masked.role,
    verified: EMAIL_VERIFICATION_REQUIRED ? Boolean(user.verified && user.emailVerifiedAt) : Boolean(masked.verified),
    isSuspended: Boolean(user.isSuspended),
    department: masked.department,
    year: masked.year,
    avatar: masked.avatar,
    bio: masked.bio,
  };
};

const isBootstrapAdmin = (email) => ADMIN_EMAILS.includes(normalizeEmail(email));

const sendVerificationForUser = async (user) => {
  const rawToken = createVerificationToken();
  user.emailVerificationTokenHash = hashVerificationToken(rawToken);
  user.emailVerificationExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
  user.emailVerificationSentAt = new Date();
  await user.save();
  await sendVerificationEmail({ to: user.email, name: user.name, token: rawToken });
};

export const register = async (req, res, next) => {
  try {
    const name = req.body.name.trim();
    const email = normalizeEmail(req.body.email);
    const { password, department, year } = req.body;

    if (EMAIL_VERIFICATION_REQUIRED && !isUniversityEmail(email)) {
      return res.status(400).json({
        success: false,
        message: `Use your university email address (${UNIVERSITY_EMAIL_DOMAINS.join(', ')}).`,
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const shouldBootstrapAdmin = isBootstrapAdmin(email);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: shouldBootstrapAdmin ? 'admin' : 'student',
      department: department || 'Computer Science & Engineering',
      year: year || '3rd Year',
      verified: shouldBootstrapAdmin || !EMAIL_VERIFICATION_REQUIRED,
      emailVerifiedAt: shouldBootstrapAdmin ? new Date() : null,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
    });

    if (EMAIL_VERIFICATION_REQUIRED) {
      try {
        await sendVerificationForUser(user);
      } catch (mailError) {
        console.error('[Email verification] Delivery failed; resend is available:', mailError.message);
        return res.status(503).json({
          success: false,
          verificationRequired: true,
          message: 'Your account was created, but verification email delivery failed. Please try resending the verification email shortly.',
        });
      }

      return res.status(201).json({
        success: true,
        verificationRequired: true,
        message: 'Account created. Check your university inbox for the verification link before signing in.',
        user: publicUser(user),
      });
    }

    const token = generateToken(user._id);
    return res.status(201).json({ success: true, token, user: publicUser(user) });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;
    const user = await User.findOne({ email, isDeleted: { $ne: true } }).select('+passwordHash');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        success: false,
        message: user.suspendedReason
          ? `Your account has been suspended: ${user.suspendedReason}`
          : 'Your account has been suspended by Platform Admin.',
      });
    }

    if (isBootstrapAdmin(email) && user.role !== 'admin') {
      user.role = 'admin';
      user.verified = true;
      user.emailVerifiedAt = user.emailVerifiedAt || new Date();
      await user.save();
    }

    if (EMAIL_VERIFICATION_REQUIRED && (!user.verified || !user.emailVerifiedAt)) {
      return res.status(403).json({
        success: false,
        message: 'Verify your university email before signing in.',
        error: { code: EMAIL_NOT_VERIFIED, message: 'Verify your university email before signing in.' },
      });
    }

    return res.json({ success: true, token: generateToken(user._id), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const tokenHash = hashVerificationToken(req.body.token);
    const user = await User.findOneAndUpdate(
      {
        email,
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: { $gt: new Date() },
        isDeleted: { $ne: true },
      },
      {
        $set: { verified: true, emailVerifiedAt: new Date() },
        $unset: {
          emailVerificationTokenHash: 1,
          emailVerificationExpiresAt: 1,
          emailVerificationSentAt: 1,
        },
      },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'This verification link is invalid, expired, or has already been used. Request a new link and try again.',
      });
    }

    return res.json({ success: true, message: 'University email verified. You can now sign in.' });
  } catch (error) {
    next(error);
  }
};

export const resendVerificationEmail = async (req, res, next) => {
  const email = normalizeEmail(req.body.email);
  try {
    if (!EMAIL_VERIFICATION_REQUIRED || !isUniversityEmail(email)) {
      return res.json({ success: true, message: GENERIC_RESEND_MESSAGE });
    }

    const user = await User.findOne({
      email,
      isDeleted: { $ne: true },
      $or: [
        { verified: { $ne: true } },
        { emailVerifiedAt: null },
        { emailVerifiedAt: { $exists: false } },
      ],
    }).select('+emailVerificationTokenHash +emailVerificationExpiresAt +emailVerificationSentAt');

    if (!user) return res.json({ success: true, message: GENERIC_RESEND_MESSAGE });

    const lastSentAt = user.emailVerificationSentAt?.getTime?.() || 0;
    if (Date.now() - lastSentAt < 60 * 1000) {
      return res.status(429).json({ success: false, message: 'Please wait at least one minute before requesting another verification email.' });
    }

    try {
      await sendVerificationForUser(user);
    } catch (mailError) {
      console.error('[Email verification] Resend delivery failed:', mailError.message);
      // Avoid confirming account existence or SMTP details to the requester.
    }

    return res.json({ success: true, message: GENERIC_RESEND_MESSAGE });
  } catch (error) {
    next(error);
  }
};

export const googleLogin = async (req, res, next) => {
  try {
    if (!googleClient || !GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        success: false,
        message: 'Google Sign-In is not configured on this server yet.',
      });
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: req.body.credential.trim(),
        audience: GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Google sign-in token. Please try again.',
      });
    }

    const email = normalizeEmail(payload?.email);
    if (!email || !payload?.email_verified) {
      return res.status(401).json({
        success: false,
        message: 'Your Google account email must be verified to sign in.',
      });
    }

    const domain = email.slice(email.lastIndexOf('@') + 1);
    if (!GOOGLE_ALLOWED_DOMAINS.includes(domain)) {
      return res.status(403).json({
        success: false,
        message: `Only @${GOOGLE_ALLOWED_DOMAINS.join(', @')} Google accounts are allowed.`,
      });
    }

    let user = await User.findOne({ email }).select('+googleId');
    if (user) {
      if (user.isDeleted) {
        return res.status(403).json({
          success: false,
          message: 'This account is no longer active.',
        });
      }
      if (user.isSuspended) {
        return res.status(403).json({
          success: false,
          message: user.suspendedReason
            ? `Your account has been suspended: ${user.suspendedReason}`
            : 'Your account has been suspended by Platform Admin.',
        });
      }

      let changed = false;
      if (isBootstrapAdmin(email) && user.role !== 'admin') {
        user.role = 'admin';
        changed = true;
      }
      if (!user.googleId && payload.sub) {
        user.googleId = payload.sub;
        changed = true;
      }
      if (!user.verified) {
        user.verified = true;
        changed = true;
      }
      if (!user.emailVerifiedAt) {
        user.emailVerifiedAt = new Date();
        changed = true;
      }
      if (
        payload.picture &&
        (!user.avatar || user.avatar.includes('api.dicebear.com'))
      ) {
        user.avatar = payload.picture;
        changed = true;
      }
      if (changed) {
        await user.save();
      }
    } else {
      const displayName = (payload.name || email.split('@')[0] || 'Student').trim().slice(0, 100);
      user = await User.create({
        name: displayName,
        email,
        googleId: payload.sub || null,
        role: isBootstrapAdmin(email) ? 'admin' : 'student',
        verified: true,
        emailVerifiedAt: new Date(),
        avatar:
          payload.picture ||
          `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(displayName)}`,
      });
    }

    return res.json({
      success: true,
      token: generateToken(user._id),
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const contactAdminPublic = async (req, res, next) => {
  try {
    const contactEmail = normalizeEmail(req.body?.email);
    const allowedTypes = ['email_change', 'role_upgrade', 'password_reset', 'other'];
    const type = allowedTypes.includes(req.body?.type) ? req.body.type : 'password_reset';
    const requestedValue = String(req.body?.requestedValue || '').trim().slice(0, 254);
    const message = String(req.body?.message || '').trim().slice(0, 1000);

    if (!contactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address so Admin can contact or locate your account.',
      });
    }
    if (!message && !requestedValue) {
      return res.status(400).json({
        success: false,
        message: 'Please describe the issue or request.',
      });
    }

    const matchingUser = await User.findOne({ email: contactEmail }).select('_id');

    await AdminRequest.create({
      user: matchingUser ? matchingUser._id : null,
      contactEmail,
      type,
      requestedValue,
      message,
      status: 'pending',
    });

    return res.status(201).json({
      success: true,
      message: 'Your request has been sent to Platform Admin for review.',
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.json({ success: true, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};
