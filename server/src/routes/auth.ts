import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Notification } from '../models/Notification.js';
import {
  AUTH_COOKIE_NAME,
  AuthPayload,
  CSRF_COOKIE_NAME,
  clearAuthCookies,
  requireAuth,
  setAuthCookies,
  signAuthToken,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { recordAudit } from '../middleware/audit.js';
import { env } from '../config/env.js';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email().max(180),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const forgotSchema = z.object({
  email: z.string().email(),
});

const resetSchema = z.object({
  token: z.string().min(16),
  password: z
    .string()
    .min(8)
    .max(100)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

router.post('/student/register', authLimiter, validateBody(registerSchema), async (req, res) => {
  try {
    const { fullName, email, password } = req.body as z.infer<typeof registerSchema>;
    const normalizedEmail = email.toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    // Role is strictly pinned to 'student' — students can never self-provision as admin
    const user = await User.create({
      fullName,
      email: normalizedEmail,
      passwordHash,
      role: 'student',
      status: 'active',
      onboardingCompleted: false,
      lastLoginAt: new Date(),
    });

    await StudentProfile.create({ userId: user._id });
    await Notification.create({
      userId: user._id,
      title: 'Welcome to IncuX AI CareerForge',
      message: 'Complete your onboarding profile to personalize assessments, roadmaps, and job matches.',
      type: 'info',
      link: '/onboarding',
    });

    const token = signAuthToken({ userId: user._id.toString(), role: 'student', email: user.email });
    const csrfToken = setAuthCookies(res, token);

    await recordAudit({
      actorId: user._id.toString(),
      actorRole: 'student',
      action: 'auth:student_register',
      resourceType: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
    });

    res.status(201).json({
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        onboardingCompleted: user.onboardingCompleted,
        aiConsentGranted: user.aiConsentGranted,
      },
      csrfToken,
    });
  } catch (err) {
    console.error('Student register error:', err);
    res.status(500).json({ error: 'Unable to register account right now.' });
  }
});

router.post('/student/login', authLimiter, validateBody(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.role !== 'student') {
      res.status(403).json({ error: 'Administrators must sign in through the Admin Portal.' });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Account suspended. Please contact your placement administrator.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken({ userId: user._id.toString(), role: user.role, email: user.email });
    const csrfToken = setAuthCookies(res, token);

    await recordAudit({
      actorId: user._id.toString(),
      actorRole: 'student',
      action: 'auth:student_login',
      resourceType: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
    });

    res.json({
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        onboardingCompleted: user.onboardingCompleted,
        aiConsentGranted: user.aiConsentGranted,
      },
      csrfToken,
    });
  } catch (err) {
    console.error('Student login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.post('/admin/login', authLimiter, validateBody(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

    if (!user) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    if (user.role !== 'admin') {
      res.status(403).json({ error: 'Access denied. Student accounts cannot sign in to the Admin Portal.' });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Administrator account is suspended.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken({ userId: user._id.toString(), role: 'admin', email: user.email });
    const csrfToken = setAuthCookies(res, token);

    await recordAudit({
      actorId: user._id.toString(),
      actorRole: 'admin',
      action: 'auth:admin_login',
      resourceType: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
    });

    res.json({
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        onboardingCompleted: true,
        aiConsentGranted: user.aiConsentGranted,
      },
      csrfToken,
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Admin authentication failed.' });
  }
});

router.post('/logout', async (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (token) {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
      await recordAudit({
        actorId: decoded.userId,
        actorRole: decoded.role,
        action: 'auth:logout',
        resourceType: 'User',
        resourceId: decoded.userId,
        ipAddress: req.ip,
      });
    } catch {
      // Ignore expired/invalid cookie on logout
    }
  }
  clearAuthCookies(res);
  res.json({ ok: true });
});

router.get('/session', async (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    res.json({ authenticated: false, user: null, profile: null });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    const user = await User.findById(decoded.userId).lean();
    if (!user || user.status === 'suspended') {
      clearAuthCookies(res);
      res.json({ authenticated: false, user: null, profile: null });
      return;
    }

    const profile =
      user.role === 'student' ? await StudentProfile.findOne({ userId: user._id }).lean() : null;

    res.json({
      authenticated: true,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        onboardingCompleted: user.onboardingCompleted,
        aiConsentGranted: user.aiConsentGranted,
      },
      profile,
      csrfToken: req.cookies?.[CSRF_COOKIE_NAME] || undefined,
    });
  } catch {
    clearAuthCookies(res);
    res.json({ authenticated: false, user: null, profile: null });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.auth!.userId).lean();
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const profile =
    user.role === 'student' ? await StudentProfile.findOne({ userId: user._id }).lean() : null;

  res.json({
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: user.status,
      onboardingCompleted: user.onboardingCompleted,
      aiConsentGranted: user.aiConsentGranted,
    },
    profile,
    csrfToken: req.cookies?.[CSRF_COOKIE_NAME] || undefined,
  });
});

router.post('/forgot-password', authLimiter, validateBody(forgotSchema), async (req, res) => {
  const { email } = req.body as z.infer<typeof forgotSchema>;
  const user = await User.findOne({ email: email.toLowerCase() });

  let devResetToken: string | undefined;
  if (user) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetTokenHash = hash;
    user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    if (env.NODE_ENV !== 'production') {
      devResetToken = rawToken;
    }
  }

  res.json({
    message: 'If an account matches that email, a password reset link has been generated.',
    ...(devResetToken ? { devResetToken } : {}),
  });
});

router.post('/reset-password', authLimiter, validateBody(resetSchema), async (req, res) => {
  const { token, password } = req.body as z.infer<typeof resetSchema>;
  const hash = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetTokenHash: hash,
    resetTokenExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetTokenHash +resetTokenExpiresAt');

  if (!user) {
    res.status(400).json({ error: 'Reset token is invalid or has expired.' });
    return;
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  await user.save();

  await recordAudit({
    actorId: user._id.toString(),
    actorRole: user.role,
    action: 'auth:password_reset',
    resourceType: 'User',
    resourceId: user._id.toString(),
    ipAddress: req.ip,
  });

  res.json({ message: 'Password updated successfully. You may now sign in.' });
});

router.post(
  '/consent',
  requireAuth,
  validateBody(z.object({ granted: z.boolean() })),
  async (req, res) => {
    const { granted } = req.body as { granted: boolean };
    const user = await User.findByIdAndUpdate(
      req.auth!.userId,
      { aiConsentGranted: granted, aiConsentUpdatedAt: new Date() },
      { new: true }
    ).lean();

    await recordAudit({
      actorId: req.auth!.userId,
      actorRole: req.auth!.role,
      action: granted ? 'privacy:ai_consent_granted' : 'privacy:ai_consent_revoked',
      resourceType: 'User',
      resourceId: req.auth!.userId,
    });

    res.json({ aiConsentGranted: Boolean(user?.aiConsentGranted) });
  }
);

export default router;
