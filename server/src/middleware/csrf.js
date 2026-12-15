import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function extractOriginFromHeader(headerValue) {
  if (!headerValue) return null;
  try {
    return new URL(String(headerValue)).origin;
  } catch {
    return null;
  }
}

function isAllowedOrigin(req) {
  const originHeader = req.get('origin');
  if (originHeader) {
    const parsedOrigin = extractOriginFromHeader(originHeader);
    return Boolean(parsedOrigin && env.corsOrigins.includes(parsedOrigin));
  }

  const refererHeader = req.get('referer');
  if (refererHeader) {
    const parsedRefererOrigin = extractOriginFromHeader(refererHeader);
    return Boolean(
      parsedRefererOrigin && env.corsOrigins.includes(parsedRefererOrigin)
    );
  }

  return true;
}

function tokensMatch(cookieToken, headerToken) {
  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    cookieToken.length === 0 ||
    cookieToken.length !== headerToken.length
  ) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(cookieToken, 'utf8'),
    Buffer.from(headerToken, 'utf8')
  );
}

/**
 * Validates Origin/Referer and enforces double-submit CSRF tokens on
 * cookie-authenticated state-changing requests (POST, PUT, PATCH, DELETE).
 */
export function requireCsrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const path = req.originalUrl ? req.originalUrl.split('?')[0] : req.path;

  if (!isAllowedOrigin(req)) {
    logger.warn('csrf_validation_failed', {
      requestId: req.requestId,
      reason: 'disallowed_origin',
      method: req.method,
      path,
    });
    return res.status(403).json({
      status: 'error',
      message: 'Cross-origin request blocked by CSRF protection',
    });
  }

  const hasAuthCookie = Boolean(req.cookies?.[env.cookieName]);
  if (hasAuthCookie) {
    const cookieToken = req.cookies?.[env.csrfCookieName];
    const headerToken = req.get('x-csrf-token');

    if (!tokensMatch(cookieToken, headerToken)) {
      logger.warn('csrf_validation_failed', {
        requestId: req.requestId,
        reason: 'token_mismatch_or_missing',
        method: req.method,
        path,
      });
      return res.status(403).json({
        status: 'error',
        message: 'Invalid or missing CSRF token',
      });
    }
  }

  return next();
}
