import crypto from 'node:crypto';
import { logger } from '../utils/logger.js';

const VALID_REQUEST_ID_REGEX = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * Assigns a validated incoming X-Request-Id or generates a fresh UUID,
 * attaches it to req.requestId, and echoes it in X-Request-Id response header.
 */
export function requestIdMiddleware(req, res, next) {
  const incoming = req.get('x-request-id');
  const requestId =
    typeof incoming === 'string' && VALID_REQUEST_ID_REGEX.test(incoming.trim())
      ? incoming.trim()
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  return next();
}

/**
 * Logs completed HTTP requests with method, query-stripped path, status, duration, and requestId.
 * Never logs Authorization headers, Cookie headers, CSRF tokens, or request bodies.
 */
function getElapsedMs(startMark) {
  if (typeof process?.hrtime?.bigint === 'function' && typeof startMark === 'bigint') {
    return Math.round((Number(process.hrtime.bigint() - startMark) / 1e6) * 100) / 100;
  }
  const now = typeof performance?.now === 'function' ? performance.now() : Date.now();
  return Math.round((now - Number(startMark)) * 100) / 100;
}

export function httpRequestLogger(req, res, next) {
  const startMark =
    typeof process?.hrtime?.bigint === 'function'
      ? process.hrtime.bigint()
      : typeof performance?.now === 'function'
        ? performance.now()
        : Date.now();

  res.on('finish', () => {
    const durationMs = getElapsedMs(startMark);
    const rawPath = req.originalUrl ? req.originalUrl.split('?')[0] : req.path;

    logger.info('http_request', {
      requestId: req.requestId,
      method: req.method,
      path: rawPath,
      statusCode: res.statusCode,
      durationMs,
      ...(req.user?.id ? { userId: req.user.id } : {}),
      ...(req.user?.organizationId
        ? { organizationId: req.user.organizationId }
        : {}),
    });
  });

  return next();
}
