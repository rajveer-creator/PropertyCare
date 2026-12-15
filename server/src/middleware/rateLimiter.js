import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

function clientKeyGenerator(req) {
  if (req.user?.id) {
    return `user:${req.user.id}`;
  }
  return ipKeyGenerator(req.ip || '127.0.0.1');
}

export function createRateLimiter({ windowMs, max, message, validate }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    ...(validate ? { validate } : {}),
    keyGenerator: clientKeyGenerator,
    handler: (_req, res) => {
      res.status(429).json({
        status: 'error',
        message,
      });
    },
  });
}

function createLazyRateLimiter(getOptions) {
  let limiter = null;

  return function lazyRateLimiterMiddleware(req, res, next) {
    if (!limiter) {
      // Initialized once on first request so Cloudflare Worker env bindings are available.
      limiter = createRateLimiter({
        ...getOptions(),
        validate: { creationStack: false },
      });
    }
    return limiter(req, res, next);
  };
}

/**
 * Rate limiter for authentication endpoints (login & registration).
 */
export const authRateLimiter = createLazyRateLimiter(() => ({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitAuthMax,
  message: 'Too many authentication attempts. Please try again later.',
}));

/**
 * General rate limiter for authenticated API traffic (keyed per authenticated user).
 */
export const apiRateLimiter = createLazyRateLimiter(() => ({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitApiMax,
  message: 'Too many API requests. Please slow down and try again shortly.',
}));

/**
 * Stricter rate limiter for expensive or sensitive write operations.
 */
export const sensitiveActionRateLimiter = createLazyRateLimiter(() => ({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitSensitiveMax,
  message: 'Too many requests for this action. Please try again later.',
}));
