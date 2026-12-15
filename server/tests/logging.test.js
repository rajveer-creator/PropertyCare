import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { addLogListener, redactLogData } from '../src/utils/logger.js';

let server;
let baseUrl;

const runId = Date.now();
const tenantEmail = `log.tenant.${runId}@test.propertycare.local`;
const testPassword = 'TestPassword123!';

function extractCookie(setCookieHeaders) {
  if (!setCookieHeaders || setCookieHeaders.length === 0) return '';
  return setCookieHeaders.map((header) => header.split(';')[0]).join('; ');
}

describe('PropertyCare Structured Logging & Security Monitoring Suite (Step 2.7)', () => {
  let tenantCookie = '';
  let tenantId = '';
  const capturedLogs = [];
  let removeListener;

  before(async () => {
    removeListener = addLogListener((entry) => {
      capturedLogs.push(entry);
    });

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const hashedPassword = await bcrypt.hash(testPassword, 12);
    const tenant = await prisma.user.create({
      data: {
        name: 'Logging Test Resident',
        email: tenantEmail,
        password: hashedPassword,
        role: 'TENANT',
        organizationId: null,
      },
    });
    tenantId = tenant.id;
  });

  after(async () => {
    if (removeListener) removeListener();
    if (tenantId) {
      await prisma.user.deleteMany({ where: { id: tenantId } });
    }
    await prisma.$disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  it('1. Generates a unique X-Request-Id, preserves valid IDs, and replaces invalid IDs', async () => {
    const autoRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(autoRes.status, 200);
    const autoId = autoRes.headers.get('x-request-id');
    assert.ok(autoId && /^[0-9a-f-]{36}$/i.test(autoId));

    const validIncoming = 'req-valid-id-12345678';
    const validRes = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { 'X-Request-Id': validIncoming },
    });
    assert.equal(validRes.headers.get('x-request-id'), validIncoming);

    const invalidIncoming = 'bad!id@with#invalid$chars';
    const invalidRes = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { 'X-Request-Id': invalidIncoming },
    });
    const replacedId = invalidRes.headers.get('x-request-id');
    assert.notEqual(replacedId, invalidIncoming);
    assert.ok(/^[0-9a-f-]{36}$/i.test(replacedId));
  });

  it('2. Logs HTTP request method, query-stripped path, statusCode, durationMs, and requestId', async () => {
    capturedLogs.length = 0;
    const reqId = 'req-http-log-123456';
    const res = await fetch(`${baseUrl}/api/v1/health?secretToken=shouldNotLog`, {
      headers: { 'X-Request-Id': reqId },
    });
    assert.equal(res.status, 200);

    const httpLog = capturedLogs.find(
      (entry) => entry.event === 'http_request' && entry.requestId === reqId
    );
    assert.ok(httpLog);
    assert.equal(httpLog.method, 'GET');
    assert.equal(httpLog.path, '/api/v1/health');
    assert.equal(httpLog.statusCode, 200);
    assert.equal(typeof httpLog.durationMs, 'number');
    assert.equal(JSON.stringify(httpLog).includes('shouldNotLog'), false);
  });

  it('3. Logs auth_login_failed and auth_login_success without exposing passwords or tokens', async () => {
    capturedLogs.length = 0;
    const failRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Request-Id': 'req-login-fail-001',
      },
      body: JSON.stringify({
        email: tenantEmail,
        password: 'WrongPassword123!',
      }),
    });
    assert.equal(failRes.status, 401);

    const failLog = capturedLogs.find(
      (e) =>
        e.event === 'auth_login_failed' &&
        e.requestId === 'req-login-fail-001'
    );
    assert.ok(failLog);
    assert.equal(JSON.stringify(failLog).includes('WrongPassword123!'), false);

    const okRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Request-Id': 'req-login-ok-0001',
      },
      body: JSON.stringify({
        email: tenantEmail,
        password: testPassword,
      }),
    });
    assert.equal(okRes.status, 200);
    tenantCookie = extractCookie(okRes.headers.getSetCookie());

    const okLog = capturedLogs.find(
      (e) =>
        e.event === 'auth_login_success' && e.requestId === 'req-login-ok-0001'
    );
    assert.ok(okLog);
    assert.equal(okLog.userId, tenantId);
    assert.equal(okLog.role, 'TENANT');
    assert.equal(JSON.stringify(okLog).includes(testPassword), false);
  });

  it('4. Logs csrf_validation_failed and rbac_forbidden security events', async () => {
    capturedLogs.length = 0;
    const csrfFailRes = await fetch(`${baseUrl}/api/v1/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: tenantCookie,
        'X-Request-Id': 'req-csrf-fail-0001',
      },
      body: JSON.stringify({ title: 'Should fail CSRF' }),
    });
    assert.equal(csrfFailRes.status, 403);

    const csrfLog = capturedLogs.find(
      (e) =>
        e.event === 'csrf_validation_failed' &&
        e.requestId === 'req-csrf-fail-0001'
    );
    assert.ok(csrfLog);

    const forbiddenRes = await fetch(`${baseUrl}/api/v1/properties`, {
      method: 'GET',
      headers: {
        Cookie: tenantCookie,
        'X-Request-Id': 'req-rbac-deny-0001',
      },
    });
    assert.equal(forbiddenRes.status, 403);

    const rbacLog = capturedLogs.find(
      (e) =>
        e.event === 'rbac_forbidden' && e.requestId === 'req-rbac-deny-0001'
    );
    assert.ok(rbacLog);
    assert.equal(rbacLog.role, 'TENANT');
  });

  it('5. Redacts sensitive fields, masks emails, and prevents log injection', () => {
    const redacted = redactLogData({
      password: 'plain-password',
      jwtSecret: 'super-secret-jwt-key',
      authorization: 'Bearer abc.def.ghi',
      cookie: 'pc_token=xyz',
      csrfToken: 'csrf-123',
      databaseUrl: 'postgresql://postgres:pw@localhost:5432/db',
      email: 'resident@example.com',
      message: 'line1\nline2\r\ninjected',
    });

    assert.equal(redacted.password, '[REDACTED]');
    assert.equal(redacted.jwtSecret, '[REDACTED]');
    assert.equal(redacted.authorization, '[REDACTED]');
    assert.equal(redacted.cookie, '[REDACTED]');
    assert.equal(redacted.csrfToken, '[REDACTED]');
    assert.equal(redacted.databaseUrl, '[REDACTED]');
    assert.equal(redacted.email, 'r***@example.com');
    assert.equal(redacted.message.includes('\n'), false);
    assert.equal(redacted.message.includes('\r'), false);
  });

  it('6. Logs unexpected 500 errors with requestId and returns safe production response', () => {
    capturedLogs.length = 0;
    const mockReq = {
      requestId: 'req-err-500-00001',
      method: 'GET',
      originalUrl: '/api/v1/test-boom?token=abc',
    };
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

    errorHandler(
      new Error('Sensitive DB connection stack detail'),
      mockReq,
      mockRes,
      () => {}
    );

    assert.equal(mockRes.statusCode, 500);
    assert.equal(mockRes.body.message, 'Internal server error');
    assert.equal(mockRes.body.requestId, 'req-err-500-00001');
    assert.equal(JSON.stringify(mockRes.body).includes('Sensitive DB'), false);

    const errLog = capturedLogs.find(
      (e) =>
        e.event === 'unhandled_error' && e.requestId === 'req-err-500-00001'
    );
    assert.ok(errLog);
    assert.equal(errLog.path, '/api/v1/test-boom');
  });
});
