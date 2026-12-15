import 'dotenv/config';
import { isWorkerRuntime, runtimeStorage } from './runtimeContext.js';

const ALLOWED_NODE_ENVS = new Set(['development', 'test', 'production']);
const ALLOWED_SAME_SITE = new Set(['lax', 'strict', 'none']);
const ALLOWED_TRUST_PROXY_KEYWORDS = new Set([
  'loopback',
  'linklocal',
  'uniquelocal',
]);
const PLACEHOLDER_SECRETS = new Set([
  'replace-with-a-long-random-secret-key',
  'changeme',
  'secret',
]);

function parseTrustProxy(rawValue) {
  if (rawValue === undefined || rawValue === '') {
    return false;
  }

  const normalized = String(rawValue).trim().toLowerCase();
  if (normalized === 'false' || normalized === '0') {
    return false;
  }

  if (normalized === 'true') {
    throw new Error(
      'TRUST_PROXY cannot be "true" because trusting arbitrary proxy chains is unsafe; use a hop count (e.g. 1) or subnet keyword'
    );
  }

  if (ALLOWED_TRUST_PROXY_KEYWORDS.has(normalized)) {
    return normalized;
  }

  if (/^\d+$/.test(normalized)) {
    const hops = Number(normalized);
    if (hops >= 1 && hops <= 10) {
      return hops;
    }
  }

  throw new Error(
    'TRUST_PROXY must be false, an integer between 1 and 10, or one of: loopback, linklocal, uniquelocal'
  );
}

function parseCorsOrigins(rawValue, nodeEnv) {
  const hasExplicitValue =
    rawValue !== undefined && String(rawValue).trim() !== '';

  if (nodeEnv === 'production' && !hasExplicitValue) {
    throw new Error('CORS_ORIGIN must be explicitly configured in production');
  }

  const raw = hasExplicitValue
    ? String(rawValue).trim()
    : 'http://localhost:5173';

  const origins = raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error('CORS_ORIGIN must specify at least one allowed origin');
  }

  return origins.map((origin) => {
    if (origin === '*') {
      throw new Error(
        'CORS_ORIGIN cannot contain wildcard "*" when credentials are enabled'
      );
    }

    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`CORS_ORIGIN contains an invalid URL: ${origin}`);
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`CORS_ORIGIN must use http or https: ${origin}`);
    }

    return parsed.origin;
  });
}

/**
 * Validates environment variables without ever logging secret values.
 */
export function validateEnv(rawEnv = process.env) {
  const nodeEnv = (rawEnv.NODE_ENV || 'development').trim();
  if (!ALLOWED_NODE_ENVS.has(nodeEnv)) {
    throw new Error(
      `NODE_ENV must be one of: development, test, production`
    );
  }

  const port = rawEnv.PORT !== undefined && rawEnv.PORT !== '' ? Number(rawEnv.PORT) : 5000;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid integer between 1 and 65535');
  }

  const databaseUrl = (rawEnv.DATABASE_URL || '').trim();
  if (
    !databaseUrl ||
    (!databaseUrl.startsWith('postgresql://') &&
      !databaseUrl.startsWith('postgres://'))
  ) {
    throw new Error(
      'DATABASE_URL must be configured with a valid postgresql:// connection string'
    );
  }

  const jwtSecret = (rawEnv.JWT_SECRET || '').trim();
  if (!jwtSecret || jwtSecret.length < 32 || PLACEHOLDER_SECRETS.has(jwtSecret)) {
    throw new Error(
      'JWT_SECRET must be configured with a strong secret of at least 32 characters'
    );
  }

  const corsOrigins = parseCorsOrigins(rawEnv.CORS_ORIGIN, nodeEnv);

  const cookieSameSite = (rawEnv.COOKIE_SAME_SITE || 'lax').trim().toLowerCase();
  if (!ALLOWED_SAME_SITE.has(cookieSameSite)) {
    throw new Error('COOKIE_SAME_SITE must be one of: lax, strict, none');
  }

  const trustProxy = parseTrustProxy(rawEnv.TRUST_PROXY);

  const parsePositiveIntEnv = (rawValue, fallback, name) => {
    if (rawValue === undefined || rawValue === '') return fallback;
    const parsed = Number(rawValue);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new Error(`${name} must be a positive integer`);
    }
    return parsed;
  };

  const rateLimitWindowMs = parsePositiveIntEnv(
    rawEnv.RATE_LIMIT_WINDOW_MS,
    15 * 60 * 1000,
    'RATE_LIMIT_WINDOW_MS'
  );
  const rateLimitAuthMax = parsePositiveIntEnv(
    rawEnv.RATE_LIMIT_AUTH_MAX,
    30,
    'RATE_LIMIT_AUTH_MAX'
  );
  const rateLimitApiMax = parsePositiveIntEnv(
    rawEnv.RATE_LIMIT_API_MAX,
    300,
    'RATE_LIMIT_API_MAX'
  );
  const rateLimitSensitiveMax = parsePositiveIntEnv(
    rawEnv.RATE_LIMIT_SENSITIVE_MAX,
    60,
    'RATE_LIMIT_SENSITIVE_MAX'
  );

  const allowedLogLevels = new Set(['error', 'warn', 'info', 'debug', 'silent']);
  const logLevel = (rawEnv.LOG_LEVEL || 'info').trim().toLowerCase();
  if (!allowedLogLevels.has(logLevel)) {
    throw new Error(
      'LOG_LEVEL must be one of: error, warn, info, debug, silent'
    );
  }

  return {
    port,
    nodeEnv,
    corsOrigin: corsOrigins[0],
    corsOrigins,
    databaseUrl,
    jwtSecret,
    jwtExpiresIn: (rawEnv.JWT_EXPIRES_IN || '7d').trim(),
    cookieName: (rawEnv.COOKIE_NAME || 'pc_token').trim(),
    csrfCookieName: (rawEnv.CSRF_COOKIE_NAME || 'pc_csrf').trim(),
    cookieSameSite,
    trustProxy,
    rateLimitWindowMs,
    rateLimitAuthMax,
    rateLimitApiMax,
    rateLimitSensitiveMax,
    logLevel,
  };
}

const nodeEnvConfig = isWorkerRuntime() ? null : validateEnv();

function getActiveEnv() {
  const scoped = runtimeStorage.getStore()?.env;
  if (scoped) return scoped;
  if (nodeEnvConfig) return nodeEnvConfig;
  throw new Error('Environment configuration has not been initialized for this request');
}

export const env = new Proxy(
  {},
  {
    get(_target, prop) {
      return getActiveEnv()[prop];
    },
    ownKeys() {
      return Reflect.ownKeys(getActiveEnv());
    },
    getOwnPropertyDescriptor(_target, prop) {
      return Reflect.getOwnPropertyDescriptor(getActiveEnv(), prop);
    },
  }
);
