import { env } from '../config/env.js';

const LOG_LEVEL_WEIGHT = {
  silent: -1,
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const REDACTED_KEY_FRAGMENTS = [
  'password',
  'token',
  'secret',
  'authorization',
  'cookie',
  'csrf',
  'database_url',
  'databaseurl',
];

const listeners = new Set();

export function addLogListener(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function sanitizeLogString(value) {
  let out = '';
  const str = String(value);
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    out += code <= 31 || code === 127 ? ' ' : str[i];
  }
  return out;
}

function maskEmail(email) {
  const str = sanitizeLogString(email);
  const atIndex = str.indexOf('@');
  if (atIndex <= 1) return '***';
  return `${str[0]}***${str.slice(atIndex)}`;
}

function isSensitiveKey(key) {
  const lower = String(key).toLowerCase();
  return REDACTED_KEY_FRAGMENTS.some((fragment) => lower.includes(fragment));
}

export function redactLogData(value, depth = 0) {
  if (value === null || value === undefined) return value;
  if (depth > 5) return '[MAX_DEPTH]';

  if (typeof value === 'string') {
    return sanitizeLogString(value);
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactLogData(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (isSensitiveKey(k)) {
        out[k] = '[REDACTED]';
      } else if (String(k).toLowerCase() === 'email' && typeof v === 'string') {
        out[k] = maskEmail(v);
      } else {
        out[k] = redactLogData(v, depth + 1);
      }
    }
    return out;
  }

  return sanitizeLogString(value);
}

function writeLog(level, event, meta = {}) {
  const configuredWeight = LOG_LEVEL_WEIGHT[env.logLevel] ?? LOG_LEVEL_WEIGHT.info;
  if (LOG_LEVEL_WEIGHT[level] > configuredWeight) {
    return null;
  }

  const sanitizedMeta = redactLogData(meta);
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event: sanitizeLogString(event),
    ...(sanitizedMeta && typeof sanitizedMeta === 'object' ? sanitizedMeta : {}),
  };

  for (const listener of listeners) {
    try {
      listener(entry);
    } catch {
      // Never let a log listener break request handling
    }
  }

  if (env.nodeEnv !== 'test') {
    const line = JSON.stringify(entry);
    if (level === 'error') {
      console.error(line);
    } else if (level === 'warn') {
      console.warn(line);
    } else {
      console.log(line);
    }
  }

  return entry;
}

export const logger = {
  error: (event, meta) => writeLog('error', event, meta),
  warn: (event, meta) => writeLog('warn', event, meta),
  info: (event, meta) => writeLog('info', event, meta),
  debug: (event, meta) => writeLog('debug', event, meta),
};
