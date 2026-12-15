import { checkDatabaseConnection } from '../config/prisma.js';

/**
 * GET /api/v1/health
 * Liveness endpoint indicating the API process is running.
 */
export function getHealth(_req, res) {
  const uptimeSeconds =
    typeof process?.uptime === 'function' ? Math.floor(process.uptime()) : 0;

  return res.status(200).json({
    status: 'ok',
    service: 'propertycare-api',
    version: 'v1',
    uptimeSeconds,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Internal readiness handler supporting dependency injection for tests.
 */
export async function getReadinessWithCheck(
  _req,
  res,
  checkDb = checkDatabaseConnection
) {
  const db = await checkDb();
  const isReady = Boolean(db?.connected);

  return res.status(isReady ? 200 : 503).json({
    status: isReady ? 'ok' : 'error',
    service: 'propertycare-api',
    version: 'v1',
    database: db?.status || 'unreachable',
    timestamp: new Date().toISOString(),
  });
}

/**
 * GET /api/v1/health/ready
 * Readiness endpoint verifying PostgreSQL connectivity without exposing internals.
 */
export function getReadiness(req, res) {
  return getReadinessWithCheck(req, res, checkDatabaseConnection);
}
