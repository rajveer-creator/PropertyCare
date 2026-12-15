import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env, validateEnv } from '../src/config/env.js';
import { getReadinessWithCheck } from '../src/controllers/health.controller.js';
import { prisma } from '../src/config/prisma.js';
import {
  getAuthCookieOptions,
  getCsrfCookieOptions,
  signAuthToken,
  verifyAuthToken,
} from '../src/utils/jwt.js';

let server;
let baseUrl;

const runId = Date.now();
const managerEmail = `sec.mgr.${runId}@test.propertycare.local`;
const testPassword = 'TestPassword123!';

function extractAllCookies(setCookieHeaders) {
  if (!setCookieHeaders || setCookieHeaders.length === 0) return '';
  return setCookieHeaders.map((header) => header.split(';')[0]).join('; ');
}

function getCookieValue(cookieHeader, name) {
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : '';
}

describe('PropertyCare Security Hardening Suite (Step 2.4)', () => {
  let orgId = '';
  let managerId = '';
  let managerCookies = '';
  let propertyId = '';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const hashedPassword = await bcrypt.hash(testPassword, 12);
    const org = await prisma.organization.create({
      data: {
        name: `Sec Org ${runId}`,
        slug: `sec-org-${runId}`,
      },
    });
    orgId = org.id;

    const mgr = await prisma.user.create({
      data: {
        name: 'Security Test Manager',
        email: managerEmail,
        password: hashedPassword,
        role: 'PROPERTY_MANAGER',
        organizationId: orgId,
      },
    });
    managerId = mgr.id;

    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: managerEmail, password: testPassword }),
    });
    assert.equal(loginRes.status, 200);
    const setCookies = loginRes.headers.getSetCookie();
    managerCookies = extractAllCookies(setCookies);
  });

  after(async () => {
    if (managerId) {
      await prisma.property.deleteMany({ where: { managerId } });
      await prisma.user.deleteMany({ where: { id: managerId } });
    }
    if (orgId) {
      await prisma.organization.deleteMany({ where: { id: orgId } });
    }
    await prisma.$disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  it('1. Rejects authenticated POST/PATCH/DELETE requests without X-CSRF-Token header', async () => {
    const resPost = await fetch(`${baseUrl}/api/v1/properties`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: managerCookies,
      },
      body: JSON.stringify({
        name: 'Blocked Building',
        address: '100 No Csrf Rd',
      }),
    });
    assert.equal(resPost.status, 403);
    const postData = await resPost.json();
    assert.match(postData.message, /csrf/i);

    const resLogout = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: managerCookies,
      },
    });
    assert.equal(resLogout.status, 403);
  });

  it('2. Rejects requests with mismatched X-CSRF-Token or disallowed Origin/Referer', async () => {
    const resMismatch = await fetch(`${baseUrl}/api/v1/properties`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: managerCookies,
        'X-CSRF-Token': 'wrong-csrf-token-value',
      },
      body: JSON.stringify({
        name: 'Mismatch Building',
        address: '200 Bad Token St',
      }),
    });
    assert.equal(resMismatch.status, 403);

    const csrfToken = getCookieValue(managerCookies, env.csrfCookieName);
    const resBadOrigin = await fetch(`${baseUrl}/api/v1/properties`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: managerCookies,
        'X-CSRF-Token': csrfToken,
        Origin: 'https://attacker.example.com',
      },
      body: JSON.stringify({
        name: 'Evil Origin Building',
        address: '300 Evil Ave',
      }),
    });
    assert.equal(resBadOrigin.status, 403);
  });

  it('3. Allows valid CSRF-protected POST and PATCH requests and /auth/csrf endpoint', async () => {
    const csrfRes = await fetch(`${baseUrl}/api/v1/auth/csrf`, {
      method: 'GET',
    });
    assert.equal(csrfRes.status, 200);
    const csrfData = await csrfRes.json();
    assert.ok(typeof csrfData.csrfToken === 'string' && csrfData.csrfToken.length >= 32);

    const csrfToken = getCookieValue(managerCookies, env.csrfCookieName);
    const createRes = await fetch(`${baseUrl}/api/v1/properties`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: managerCookies,
        'X-CSRF-Token': csrfToken,
        Origin: env.corsOrigin,
      },
      body: JSON.stringify({
        name: 'Valid CSRF Building',
        address: '400 Secure Blvd',
      }),
    });
    assert.equal(createRes.status, 201);
    const createData = await createRes.json();
    propertyId = createData.property.id;

    const patchRes = await fetch(`${baseUrl}/api/v1/properties/${propertyId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: managerCookies,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ name: 'Updated Secure Building' }),
    });
    assert.equal(patchRes.status, 200);
  });

  it('4. Enforces secure cookie options in development and production', () => {
    const devAuth = getAuthCookieOptions({ nodeEnv: 'development', sameSite: 'lax' });
    assert.equal(devAuth.httpOnly, true);
    assert.equal(devAuth.secure, false);
    assert.equal(devAuth.sameSite, 'lax');

    const prodLax = getAuthCookieOptions({ nodeEnv: 'production', sameSite: 'lax' });
    assert.equal(prodLax.httpOnly, true);
    assert.equal(prodLax.secure, true);
    assert.equal(prodLax.sameSite, 'lax');

    const prodNone = getAuthCookieOptions({ nodeEnv: 'production', sameSite: 'none' });
    assert.equal(prodNone.httpOnly, true);
    assert.equal(prodNone.secure, true);
    assert.equal(prodNone.sameSite, 'none');

    const prodCsrf = getCsrfCookieOptions({ nodeEnv: 'production', sameSite: 'lax' });
    assert.equal(prodCsrf.httpOnly, false);
    assert.equal(prodCsrf.secure, true);
    assert.equal(prodCsrf.sameSite, 'lax');
  });

  it('5. Pins JWT algorithm to HS256 and rejects non-HS256 tokens', () => {
    const validToken = signAuthToken({ id: managerId, role: 'PROPERTY_MANAGER' });
    const decodedHeader = jwt.decode(validToken, { complete: true }).header;
    assert.equal(decodedHeader.alg, 'HS256');

    const verified = verifyAuthToken(validToken);
    assert.equal(verified.sub, managerId);

    const hs384Token = jwt.sign(
      { sub: managerId, role: 'PROPERTY_MANAGER' },
      env.jwtSecret,
      { algorithm: 'HS384', expiresIn: '1h' }
    );
    assert.throws(() => verifyAuthToken(hs384Token));
  });

  it('6. Validates required environment variables and rejects unsafe config', () => {
    const baseValidEnv = {
      NODE_ENV: 'production',
      PORT: '5000',
      DATABASE_URL: 'postgresql://postgres:pass@localhost:5432/propertycare_db',
      JWT_SECRET: 'a-very-strong-random-jwt-secret-key-at-least-32-chars',
      CORS_ORIGIN: 'https://app.propertycare.example',
      TRUST_PROXY: '1',
      COOKIE_SAME_SITE: 'lax',
    };

    const parsed = validateEnv(baseValidEnv);
    assert.equal(parsed.trustProxy, 1);
    assert.deepEqual(parsed.corsOrigins, ['https://app.propertycare.example']);

    assert.throws(() =>
      validateEnv({ ...baseValidEnv, JWT_SECRET: 'too-short' })
    );
    assert.throws(() =>
      validateEnv({ ...baseValidEnv, DATABASE_URL: '' })
    );
    assert.throws(() =>
      validateEnv({ ...baseValidEnv, CORS_ORIGIN: '*' })
    );
    assert.throws(() =>
      validateEnv({ ...baseValidEnv, TRUST_PROXY: 'true' })
    );
    assert.throws(() =>
      validateEnv({ ...baseValidEnv, COOKIE_SAME_SITE: 'invalid' })
    );
    assert.throws(() =>
      validateEnv({ ...baseValidEnv, NODE_ENV: 'production', CORS_ORIGIN: '' })
    );
    assert.throws(() => {
      const noCors = { ...baseValidEnv, NODE_ENV: 'production' };
      delete noCors.CORS_ORIGIN;
      validateEnv(noCors);
    });

    const devFallback = validateEnv({
      ...baseValidEnv,
      NODE_ENV: 'development',
      CORS_ORIGIN: '',
    });
    assert.deepEqual(devFallback.corsOrigins, ['http://localhost:5173']);
  });

  it('7. Allows configured CORS origin and rejects unauthorized origins', async () => {
    const allowedRes = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: env.corsOrigin },
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(
      allowedRes.headers.get('access-control-allow-origin'),
      env.corsOrigin
    );
    assert.equal(
      allowedRes.headers.get('access-control-allow-credentials'),
      'true'
    );

    const blockedRes = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'https://unauthorized.example.com' },
    });
    assert.equal(blockedRes.status, 403);
    assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);
  });

  it('8. Exposes /health/ready returning 200 when connected and 503 when DB is unavailable', async () => {
    const readyRes = await fetch(`${baseUrl}/api/v1/health/ready`);
    assert.equal(readyRes.status, 200);
    const readyData = await readyRes.json();
    assert.equal(readyData.status, 'ok');
    assert.equal(readyData.database, 'connected');

    const mockRes = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        return this;
      },
    };

    await getReadinessWithCheck({}, mockRes, async () => ({
      connected: false,
      status: 'unreachable',
    }));
    assert.equal(mockRes.statusCode, 503);
    assert.equal(mockRes.body.status, 'error');
    assert.equal(mockRes.body.database, 'unreachable');
  });
});
