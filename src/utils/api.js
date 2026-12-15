const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

let cachedCsrfToken = null;

function readCsrfCookie() {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const match = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith('pc_csrf='));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : null;
}

async function ensureCsrfToken() {
  if (cachedCsrfToken) return cachedCsrfToken;

  const fromCookie = readCsrfCookie();
  if (fromCookie) {
    cachedCsrfToken = fromCookie;
    return cachedCsrfToken;
  }

  const res = await fetch(`${API_BASE}/api/v1/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.csrfToken) {
    cachedCsrfToken = data.csrfToken;
  }
  return cachedCsrfToken;
}

/**
 * Performs a JSON API request with HTTP-only cookie credentials and CSRF header included.
 * Never stores auth tokens in localStorage or sessionStorage.
 */
export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (MUTATING_METHODS.has(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      headers['X-CSRF-Token'] = token;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    credentials: 'include',
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (data && typeof data.csrfToken === 'string') {
    cachedCsrfToken = data.csrfToken;
  }

  if (path === '/api/v1/auth/logout' && response.ok) {
    cachedCsrfToken = null;
  }

  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    error.errors = data.errors || [];
    throw error;
  }

  return data;
}
