import jwt from 'jsonwebtoken';
import AdminUser from '../models/AdminUser.js';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
}

export function getJwtRefreshSecret() {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    throw new Error('JWT_REFRESH_SECRET environment variable is not configured');
  }
  return secret;
}

export function signAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), type: 'refresh' },
    getJwtRefreshSecret(),
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await AdminUser.findById(decoded.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ ok: false, error: 'Invalid or inactive account.' });
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Invalid or expired token.' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }
    if (req.user.role === 'super_admin' || roles.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({ ok: false, error: 'Insufficient role privileges.' });
  };
}

export function requirePermission(moduleName, action) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }
    if (req.user.role === 'super_admin') {
      return next();
    }
    const perms = req.user.getEffectivePermissions();
    const allowed = Array.isArray(perms?.[moduleName]) && perms[moduleName].includes(action);
    if (!allowed) {
      return res.status(403).json({
        ok: false,
        error: `Permission denied for ${moduleName}:${action}.`,
      });
    }
    return next();
  };
}
