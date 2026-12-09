import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env, isProduction } from '../config/env.js';
import { User, UserRole } from '../models/User.js';

export const AUTH_COOKIE_NAME = 'incux_token';
export const CSRF_COOKIE_NAME = 'incux_csrf';

export interface AuthPayload {
  userId: string;
  role: UserRole;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

export function signAuthToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function getCookieSecurityOptions() {
  const sameSite: 'lax' | 'none' = env.COOKIE_SAME_SITE || (isProduction ? 'none' : 'lax');
  const secure = isProduction || sameSite === 'none';
  return { sameSite, secure };
}

export function setAuthCookies(res: Response, token: string): string {
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const { sameSite, secure } = getCookieSecurityOptions();
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure,
    sameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  return csrfToken;
}

export function clearAuthCookies(res: Response): void {
  const { sameSite, secure } = getCookieSecurityOptions();
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/', httpOnly: true, sameSite, secure });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/', httpOnly: false, sameSite, secure });
}

export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    next();
    return;
  }

  // Only enforce double-submit CSRF when an authenticated session cookie is present
  const authCookie = req.cookies?.[AUTH_COOKIE_NAME];
  if (!authCookie) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfHeader = req.get('x-csrf-token');

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    res.status(403).json({ error: 'Invalid or missing CSRF token.' });
    return;
  }

  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    const user = await User.findById(decoded.userId).select('email role status').lean();
    if (!user) {
      clearAuthCookies(res);
      res.status(401).json({ error: 'Session is no longer valid.' });
      return;
    }

    if (user.status === 'suspended') {
      clearAuthCookies(res);
      res.status(403).json({ error: 'Your account has been suspended. Contact an administrator.' });
      return;
    }

    req.auth = {
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
    };
    next();
  } catch {
    clearAuthCookies(res);
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

export function requireRole(role: UserRole) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.auth.role !== role) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}
