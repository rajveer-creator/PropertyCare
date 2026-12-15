import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import {
  clearAuthCookie,
  clearCsrfCookie,
  generateCsrfToken,
  setAuthCookie,
  setCsrfCookie,
  signAuthToken,
  verifyAuthToken,
} from '../utils/jwt.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';

const BCRYPT_SALT_ROUNDS = 12;

/**
 * POST /api/v1/auth/register
 * Public tenant registration only.
 */
export async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({
        status: 'error',
        message: 'An account with this email already exists',
      });
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const createdUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        phone: phone || null,
        role: 'TENANT',
      },
      select: {
        ...SAFE_USER_SELECT,
        tokenVersion: true,
      },
    });

    const { tokenVersion, ...user } = createdUser;
    const token = signAuthToken({ ...user, tokenVersion });
    const csrfToken = generateCsrfToken();
    setAuthCookie(res, token);
    setCsrfCookie(res, csrfToken);

    return res.status(201).json({
      status: 'ok',
      user,
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/auth/login
 * Authenticates user and sets HTTP-only JWT cookie.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const userRecord = await prisma.user.findUnique({
      where: { email },
      select: {
        ...SAFE_USER_SELECT,
        password: true,
        tokenVersion: true,
      },
    });

    if (!userRecord) {
      logger.warn('auth_login_failed', {
        requestId: req.requestId,
        reason: 'invalid_credentials',
      });
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
    }

    const isMatch = await bcrypt.compare(password, userRecord.password);
    if (!isMatch) {
      logger.warn('auth_login_failed', {
        requestId: req.requestId,
        userId: userRecord.id,
        reason: 'invalid_credentials',
      });
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
    }

    const {
      password: _passwordHash,
      tokenVersion,
      ...safeUser
    } = userRecord;

    if (
      (safeUser.role === 'PROPERTY_MANAGER' || safeUser.role === 'WORKER') &&
      !safeUser.organizationId
    ) {
      logger.warn('auth_login_failed', {
        requestId: req.requestId,
        userId: safeUser.id,
        role: safeUser.role,
        reason: 'missing_organization',
      });
      return res.status(403).json({
        status: 'error',
        message: 'Account is not assigned to an organization',
      });
    }

    const token = signAuthToken({ ...safeUser, tokenVersion });
    const csrfToken = generateCsrfToken();
    setAuthCookie(res, token);
    setCsrfCookie(res, csrfToken);

    logger.info('auth_login_success', {
      requestId: req.requestId,
      userId: safeUser.id,
      role: safeUser.role,
      organizationId: safeUser.organizationId || null,
    });

    return res.status(200).json({
      status: 'ok',
      user: safeUser,
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/auth/logout
 * Clears the HTTP-only authentication cookie.
 */
export async function logout(req, res) {
  let revokedUserId = req.user?.id;
  const token = req.cookies?.[env.cookieName];

  if (token) {
    try {
      const payload = verifyAuthToken(token);
      if (payload?.sub && typeof payload.tokenVersion === 'number') {
        await prisma.user.updateMany({
          where: {
            id: payload.sub,
            tokenVersion: payload.tokenVersion,
          },
          data: {
            tokenVersion: { increment: 1 },
          },
        });
        revokedUserId = payload.sub;
      }
    } catch {
      // Expired or invalid token still clears cookies cleanly
    }
  }

  logger.info('auth_logout', {
    requestId: req.requestId,
    ...(revokedUserId ? { userId: revokedUserId } : {}),
  });
  clearAuthCookie(res);
  clearCsrfCookie(res);
  return res.status(200).json({
    status: 'ok',
    message: 'Logged out successfully',
  });
}

/**
 * GET /api/v1/auth/csrf
 * Issues or returns a double-submit CSRF token cookie.
 */
export function getCsrfToken(req, res) {
  const existingToken = req.cookies?.[env.csrfCookieName];
  const csrfToken =
    typeof existingToken === 'string' && existingToken.length >= 32
      ? existingToken
      : generateCsrfToken();

  setCsrfCookie(res, csrfToken);
  return res.status(200).json({
    status: 'ok',
    csrfToken,
  });
}

/**
 * GET /api/v1/auth/me
 * Returns the authenticated user loaded by requireAuth middleware.
 */
export function getMe(req, res) {
  const existingToken = req.cookies?.[env.csrfCookieName];
  const csrfToken =
    typeof existingToken === 'string' && existingToken.length >= 32
      ? existingToken
      : generateCsrfToken();

  if (!existingToken) {
    setCsrfCookie(res, csrfToken);
  }

  return res.status(200).json({
    status: 'ok',
    user: req.user,
    csrfToken,
  });
}
