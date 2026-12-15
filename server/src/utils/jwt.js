import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const JWT_ALGORITHM = 'HS256';

/**
 * Signs an authentication JWT for the given user using pinned HS256.
 * @param {{ id: string, role: string }} user
 * @returns {string}
 */
export function signAuthToken(user) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      tokenVersion:
        typeof user.tokenVersion === 'number' ? user.tokenVersion : 0,
    },
    env.jwtSecret,
    {
      algorithm: JWT_ALGORITHM,
      expiresIn: env.jwtExpiresIn,
    }
  );
}

/**
 * Verifies an authentication JWT allowing only HS256 and returns its decoded payload.
 * @param {string} token
 * @returns {import('jsonwebtoken').JwtPayload}
 */
export function verifyAuthToken(token) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.verify(token, env.jwtSecret, {
    algorithms: [JWT_ALGORITHM],
  });
}

/**
 * Returns consistent HTTP-only cookie options for the auth JWT.
 */
export function getAuthCookieOptions({
  nodeEnv = env.nodeEnv,
  sameSite = env.cookieSameSite,
} = {}) {
  const isProd = nodeEnv === 'production';
  const normalizedSameSite = sameSite || 'lax';

  return {
    httpOnly: true,
    secure: isProd || normalizedSameSite === 'none',
    sameSite: normalizedSameSite,
    path: '/',
    maxAge: SEVEN_DAYS_MS,
  };
}

/**
 * Returns cookie options for the double-submit CSRF token cookie.
 */
export function getCsrfCookieOptions({
  nodeEnv = env.nodeEnv,
  sameSite = env.cookieSameSite,
} = {}) {
  const isProd = nodeEnv === 'production';
  const normalizedSameSite = sameSite || 'lax';

  return {
    httpOnly: false,
    secure: isProd || normalizedSameSite === 'none',
    sameSite: normalizedSameSite,
    path: '/',
    maxAge: SEVEN_DAYS_MS,
  };
}

/**
 * Generates a cryptographically random CSRF token.
 */
export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Attaches the JWT as an HTTP-only cookie on the response.
 */
export function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, getAuthCookieOptions());
}

/**
 * Clears the HTTP-only authentication cookie.
 */
export function clearAuthCookie(res) {
  const { maxAge: _maxAge, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie(env.cookieName, clearOptions);
}

/**
 * Attaches the CSRF token cookie on the response.
 */
export function setCsrfCookie(res, token) {
  res.cookie(env.csrfCookieName, token, getCsrfCookieOptions());
}

/**
 * Clears the CSRF token cookie.
 */
export function clearCsrfCookie(res) {
  const { maxAge: _maxAge, ...clearOptions } = getCsrfCookieOptions();
  res.clearCookie(env.csrfCookieName, clearOptions);
}
