import { logger } from '../utils/logger.js';

/**
 * 404 handler for unmatched API routes.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    status: 'error',
    message: `Route ${req.method} ${req.originalUrl} not found`,
    requestId: req.requestId,
  });
}

const PRISMA_ERROR_MAP = {
  P2002: {
    status: 409,
    message: 'Conflict: duplicate record already exists',
  },
  P2025: {
    status: 404,
    message: 'Requested record was not found',
  },
  P2034: {
    status: 409,
    message: 'Concurrent update conflict; please retry',
  },
  P2003: {
    status: 400,
    message: 'Invalid reference to related record',
  },
};

/**
 * Global error handler that logs unexpected 5xx errors with requestId,
 * maps known database conflicts safely, and never leaks stack traces or DB details.
 */
export function errorHandler(err, req, res, _next) {
  const requestId = req?.requestId;
  const path = req?.originalUrl ? req.originalUrl.split('?')[0] : req?.path;

  const mappedPrisma = err?.code ? PRISMA_ERROR_MAP[err.code] : null;
  if (mappedPrisma) {
    logger.warn('prisma_conflict_error', {
      requestId,
      method: req?.method,
      path,
      prismaCode: err.code,
      statusCode: mappedPrisma.status,
    });
    return res.status(mappedPrisma.status).json({
      status: 'error',
      message: mappedPrisma.message,
      requestId,
    });
  }

  const statusCode = err?.statusCode || 500;
  if (statusCode >= 500) {
    logger.error('unhandled_error', {
      requestId,
      method: req?.method,
      path,
      statusCode,
      errorName: err?.name || 'Error',
      ...(err?.code ? { errorCode: err.code } : {}),
    });
  }

  return res.status(statusCode).json({
    status: 'error',
    message: statusCode >= 500 ? 'Internal server error' : err.message,
    requestId,
  });
}
