import crypto from 'crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { getDBStatus } from '../config/db.js';
import AdminUser from '../models/AdminUser.js';
import {
  getJwtRefreshSecret,
  requireAuth,
  signAccessToken,
  signRefreshToken,
} from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { recordAudit } from '../utils/audit.js';
import { sendEmail } from '../utils/mailer.js';

const router = Router();

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    if (!getDBStatus().connected) {
      return res.status(503).json({
        ok: false,
        error: 'MongoDB is not connected. Open your SSH tunnel / start MongoDB, then run npm run seed.',
      });
    }
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ ok: false, error: 'Email and password are required.' });
    }

    const user = await AdminUser.findOne({ email: email.toLowerCase().trim() }).select(
      '+password +refreshTokens'
    );
    if (!user || !user.isActive) {
      return res.status(401).json({ ok: false, error: 'Invalid credentials.' });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ ok: false, error: 'Invalid credentials.' });
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    user.refreshTokens = [...(user.refreshTokens || []).slice(-4), refreshToken];
    user.lastLoginAt = new Date();
    await user.save();

    req.user = user;
    await recordAudit(req, { action: 'LOGIN', module: 'auth', summary: `${user.email} signed in` });

    return res.json({
      ok: true,
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.getEffectivePermissions(),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) {
      return res.status(400).json({ ok: false, error: 'Refresh token required.' });
    }
    const decoded = jwt.verify(refreshToken, getJwtRefreshSecret());
    const user = await AdminUser.findById(decoded.sub).select('+refreshTokens');
    if (!user || !user.isActive || !user.refreshTokens.includes(refreshToken)) {
      return res.status(401).json({ ok: false, error: 'Invalid refresh token.' });
    }
    const accessToken = signAccessToken(user);
    return res.json({ ok: true, accessToken });
  } catch {
    return res.status(401).json({ ok: false, error: 'Expired or invalid refresh token.' });
  }
});

router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    const user = await AdminUser.findById(req.user._id).select('+refreshTokens');
    if (user) {
      user.refreshTokens = refreshToken
        ? user.refreshTokens.filter((t) => t !== refreshToken)
        : [];
      await user.save();
    }
    await recordAudit(req, { action: 'LOGOUT', module: 'auth', summary: `${req.user.email} signed out` });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    ok: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      permissions: req.user.getEffectivePermissions(),
      lastLoginAt: req.user.lastLoginAt,
    },
  });
});

router.post('/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!email) {
      return res.status(400).json({ ok: false, error: 'Email is required.' });
    }
    const user = await AdminUser.findOne({ email: email.toLowerCase().trim() });
    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      const adminOrigin = process.env.ADMIN_ORIGIN || 'http://localhost:5174';
      await sendEmail({
        to: user.email,
        subject: 'Chiropractor NYC Admin — Password Reset',
        text: `Reset your admin password using token: ${rawToken} or visit ${adminOrigin}/reset-password?token=${rawToken}`,
      });
    }
    return res.json({
      ok: true,
      message: 'If an account with that email exists, reset instructions have been sent.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/reset-password', authLimiter, async (req, res, next) => {
  try {
    const { token, password } = req.body || {};
    if (!token || !password || password.length < 8) {
      return res.status(400).json({
        ok: false,
        error: 'Valid token and password (min 8 chars) are required.',
      });
    }
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await AdminUser.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires +password');

    if (!user) {
      return res.status(400).json({ ok: false, error: 'Reset token is invalid or expired.' });
    }

    user.password = password;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();
    return res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
