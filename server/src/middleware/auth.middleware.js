import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { verifyAuthToken } from '../utils/jwt.js';
import { logger } from '../utils/logger.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';

/**
 * Verifies the HTTP-only JWT cookie and attaches the safe user record to req.user.
 */
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[env.cookieName];
  const path = req.originalUrl ? req.originalUrl.split('?')[0] : req.path;

  if (!token) {
    logger.warn('auth_invalid_token', {
      requestId: req.requestId,
      reason: 'missing_cookie',
      path,
    });
    return res.status(401).json({
      status: 'error',
      message: 'Authentication required',
    });
  }

  try {
    const payload = verifyAuthToken(token);
    const userRecord = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        ...SAFE_USER_SELECT,
        tokenVersion: true,
      },
    });

    if (!userRecord) {
      logger.warn('auth_invalid_token', {
        requestId: req.requestId,
        reason: 'user_not_found',
        path,
      });
      return res.status(401).json({
        status: 'error',
        message: 'Invalid authentication session',
      });
    }

    if (
      typeof payload.tokenVersion !== 'number' ||
      !Number.isInteger(payload.tokenVersion) ||
      payload.tokenVersion !== userRecord.tokenVersion
    ) {
      logger.warn('auth_invalid_token', {
        requestId: req.requestId,
        userId: userRecord.id,
        reason: 'token_revoked',
        path,
      });
      return res.status(401).json({
        status: 'error',
        message: 'Session has expired or been revoked',
      });
    }

    const { tokenVersion: _tokenVersion, ...user } = userRecord;

    if (
      (user.role === 'PROPERTY_MANAGER' || user.role === 'WORKER') &&
      !user.organizationId
    ) {
      logger.warn('auth_missing_organization', {
        requestId: req.requestId,
        userId: user.id,
        role: user.role,
        path,
      });
      return res.status(403).json({
        status: 'error',
        message: 'Account is not assigned to an organization',
      });
    }

    req.user = user;
    return next();
  } catch {
    logger.warn('auth_invalid_token', {
      requestId: req.requestId,
      reason: 'invalid_or_expired_jwt',
      path,
    });
    return res.status(401).json({
      status: 'error',
      message: 'Invalid or expired authentication token',
    });
  }
}

/**
 * Restricts route access to users matching one of the allowed roles.
 * @param  {...('PROPERTY_MANAGER'|'TENANT'|'WORKER')} allowedRoles
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn('rbac_forbidden', {
        requestId: req.requestId,
        userId: req.user.id,
        role: req.user.role,
        requiredRoles: allowedRoles,
        path: req.originalUrl ? req.originalUrl.split('?')[0] : req.path,
      });
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to perform this action',
      });
    }

    return next();
  };
}
