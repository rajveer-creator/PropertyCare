import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { prisma } from '../src/config/prisma.js';
import { seedManagerAccount } from '../src/scripts/seedManager.js';
import { signAuthToken } from '../src/utils/jwt.js';

let server;
let baseUrl;

const runId = Date.now();
const tenantEmail = `tenant.${runId}@test.propertycare.local`;
const tenantPassword = 'TenantPass123!';
const managerEmail = `manager.${runId}@test.propertycare.local`;
const managerPassword = 'ManagerPass123!';
const workerEmail = `worker.${runId}@test.propertycare.local`;
const workerPassword = 'WorkerPass123!';
const nullMgrEmail = `null.mgr.${runId}@test.propertycare.local`;
const nullWorkerEmail = `null.worker.${runId}@test.propertycare.local`;
const seedMgr1Email = `seed.mgr1.${runId}@test.propertycare.local`;
const seedMgr2Email = `seed.mgr2.${runId}@test.propertycare.local`;

const createdEmails = [
  tenantEmail,
  managerEmail,
  workerEmail,
  nullMgrEmail,
  nullWorkerEmail,
  seedMgr1Email,
  seedMgr2Email,
];

const createdOrgIds = [];

function extractCookie(setCookieHeaders) {
  if (!setCookieHeaders || setCookieHeaders.length === 0) return '';
  return setCookieHeaders.map((header) => header.split(';')[0]).join('; ');
}

async function request(path, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) {
    headers.Cookie = cookie;
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
      const csrfMatch = cookie.match(/(?:^|;\s*)pc_csrf=([^;]+)/);
      if (csrfMatch) {
        headers['X-CSRF-Token'] = decodeURIComponent(csrfMatch[1]);
      }
    }
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  const setCookie = res.headers.getSetCookie
    ? res.headers.getSetCookie()
    : [];

  return { status: res.status, data, setCookie };
}

describe('PropertyCare Authentication & Multi-Tenant Auth (Step 2.1)', () => {
  let orgId = '';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const org = await prisma.organization.create({
      data: {
        name: `Auth Test Org ${runId}`,
        slug: `auth-test-org-${runId}`,
      },
    });
    orgId = org.id;
    createdOrgIds.push(orgId);
  });

  after(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: createdEmails } },
    });
    await prisma.organization.deleteMany({
      where: { id: { in: createdOrgIds.filter(Boolean) } },
    });
    await prisma.$disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  it('1. Registers a new tenant with organizationId null and hashes password', async () => {
    const res = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Tenant',
        email: tenantEmail,
        password: tenantPassword,
        phone: '+1 555 0100',
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.user.email, tenantEmail);
    assert.equal(res.data.user.role, 'TENANT');
    assert.equal(res.data.user.organizationId, null);
    assert.equal(res.data.user.password, undefined);
    assert.ok(res.setCookie.some((c) => c.includes('HttpOnly')));
  });

  it('2. Rejects client-supplied organizationId during tenant registration', async () => {
    const res = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        name: 'Blocked Org Tenant',
        email: `blocked.${runId}@test.propertycare.local`,
        password: tenantPassword,
        organizationId: orgId,
      },
    });

    assert.equal(res.status, 400);
    assert.equal(res.data.status, 'error');
  });

  it('3. Rejects duplicate email registration with 409', async () => {
    const res = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        name: 'Duplicate Tenant',
        email: tenantEmail,
        password: tenantPassword,
      },
    });

    assert.equal(res.status, 409);
    assert.equal(res.data.status, 'error');
  });

  it('4. Verifies password is stored as a bcrypt hash, never plain text', async () => {
    const dbUser = await prisma.user.findUnique({
      where: { email: tenantEmail },
    });

    assert.ok(dbUser);
    assert.notEqual(dbUser.password, tenantPassword);
    assert.ok(dbUser.password.startsWith('$2'));
    const valid = await bcrypt.compare(tenantPassword, dbUser.password);
    assert.equal(valid, true);
  });

  it('5. Rejects invalid password on login with 401', async () => {
    const res = await request('/api/v1/auth/login', {
      method: 'POST',
      body: {
        email: tenantEmail,
        password: 'WrongPassword999!',
      },
    });

    assert.equal(res.status, 401);
    assert.equal(res.data.status, 'error');
  });

  it('6. Tenant logs in, /auth/me returns organizationId null, and logout clears cookie', async () => {
    const unauthMe = await request('/api/v1/auth/me');
    assert.equal(unauthMe.status, 401);

    const loginRes = await request('/api/v1/auth/login', {
      method: 'POST',
      body: {
        email: tenantEmail,
        password: tenantPassword,
      },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.user.organizationId, null);
    const tenantCookie = extractCookie(loginRes.setCookie);

    const meRes = await request('/api/v1/auth/me', { cookie: tenantCookie });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.email, tenantEmail);
    assert.equal(meRes.data.user.organizationId, null);

    const forbiddenWorker = await request('/api/v1/users/workers', {
      method: 'POST',
      cookie: tenantCookie,
      body: {
        name: 'Blocked Worker',
        email: workerEmail,
        password: workerPassword,
      },
    });
    assert.equal(forbiddenWorker.status, 403);

    const logoutRes = await request('/api/v1/auth/logout', {
      method: 'POST',
      cookie: tenantCookie,
    });
    assert.equal(logoutRes.status, 200);
    assert.ok(logoutRes.setCookie.some((c) => c.includes('pc_token=;')));
  });

  it('7. Manager & Worker login and /auth/me return organizationId; worker inherits manager organizationId', async () => {
    const hashedManagerPassword = await bcrypt.hash(managerPassword, 12);
    await prisma.user.create({
      data: {
        name: 'Test Manager',
        email: managerEmail,
        password: hashedManagerPassword,
        role: 'PROPERTY_MANAGER',
        organizationId: orgId,
      },
    });

    const loginRes = await request('/api/v1/auth/login', {
      method: 'POST',
      body: {
        email: managerEmail,
        password: managerPassword,
      },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.user.organizationId, orgId);
    const managerCookie = extractCookie(loginRes.setCookie);

    const mgrMe = await request('/api/v1/auth/me', { cookie: managerCookie });
    assert.equal(mgrMe.status, 200);
    assert.equal(mgrMe.data.user.organizationId, orgId);

    // Client cannot supply organizationId while creating a worker
    const badWorkerRes = await request('/api/v1/users/workers', {
      method: 'POST',
      cookie: managerCookie,
      body: {
        name: 'Bad Worker',
        email: workerEmail,
        password: workerPassword,
        organizationId: '00000000-0000-4000-8000-000000000000',
      },
    });
    assert.equal(badWorkerRes.status, 400);

    // Valid worker creation inherits manager's organizationId
    const workerRes = await request('/api/v1/users/workers', {
      method: 'POST',
      cookie: managerCookie,
      body: {
        name: 'Test Worker',
        email: workerEmail,
        password: workerPassword,
        phone: '+1 555 0200',
      },
    });
    assert.equal(workerRes.status, 201);
    assert.equal(workerRes.data.user.role, 'WORKER');
    assert.equal(workerRes.data.user.organizationId, orgId);
    assert.equal(workerRes.data.user.password, undefined);

    // Worker login and /auth/me return organizationId
    const workerLogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: {
        email: workerEmail,
        password: workerPassword,
      },
    });
    assert.equal(workerLogin.status, 200);
    assert.equal(workerLogin.data.user.organizationId, orgId);
    const workerCookie = extractCookie(workerLogin.setCookie);

    const workerMe = await request('/api/v1/auth/me', { cookie: workerCookie });
    assert.equal(workerMe.status, 200);
    assert.equal(workerMe.data.user.organizationId, orgId);
  });

  it('8. Rejects login and authenticated requests for null-organization manager or worker', async () => {
    const hashed = await bcrypt.hash(managerPassword, 12);

    let nullMgr;
    let constraintActive = false;
    try {
      nullMgr = await prisma.user.create({
        data: {
          name: 'Null Org Manager',
          email: nullMgrEmail,
          password: hashed,
          role: 'PROPERTY_MANAGER',
          organizationId: null,
        },
      });
    } catch (err) {
      if (!/users_org_required_for_staff_chk/i.test(String(err?.message || ''))) {
        throw err;
      }
      constraintActive = true;
    }

    if (constraintActive) {
      // Once Phase 3.1 CHECK constraint is applied, verify WORKER is also blocked by it
      await assert.rejects(
        prisma.user.create({
          data: {
            name: 'Null Org Worker',
            email: nullWorkerEmail,
            password: hashed,
            role: 'WORKER',
            organizationId: null,
          },
        }),
        /users_org_required_for_staff_chk/i
      );
      return;
    }

    const nullWorker = await prisma.user.create({
      data: {
        name: 'Null Org Worker',
        email: nullWorkerEmail,
        password: hashed,
        role: 'WORKER',
        organizationId: null,
      },
    });

    const mgrLogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: nullMgrEmail, password: managerPassword },
    });
    assert.equal(mgrLogin.status, 403);
    assert.equal(mgrLogin.setCookie.length, 0);

    const workerLogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: nullWorkerEmail, password: managerPassword },
    });
    assert.equal(workerLogin.status, 403);
    assert.equal(workerLogin.setCookie.length, 0);

    // Even with a valid signed JWT cookie, requireAuth rejects null-org manager/worker
    const mgrToken = signAuthToken(nullMgr);
    const mgrMe = await request('/api/v1/auth/me', {
      cookie: `pc_token=${mgrToken}`,
    });
    assert.equal(mgrMe.status, 403);

    const workerToken = signAuthToken(nullWorker);
    const workerMe = await request('/api/v1/auth/me', {
      cookie: `pc_token=${workerToken}`,
    });
    assert.equal(workerMe.status, 403);
  });

  it('9. Seeds multiple independent managers into separate Organizations and blocks silent reassignment', async () => {
    const res1 = await seedManagerAccount({
      name: 'Seed Manager One',
      email: seedMgr1Email,
      password: managerPassword,
      orgName: `Seed Org One ${runId}`,
      orgSlug: `seed-org-one-${runId}`,
    });
    assert.equal(res1.created, true);
    assert.equal(res1.manager.organizationId, res1.organization.id);
    createdOrgIds.push(res1.organization.id);

    const res2 = await seedManagerAccount({
      name: 'Seed Manager Two',
      email: seedMgr2Email,
      password: managerPassword,
      orgName: `Seed Org Two ${runId}`,
      orgSlug: `seed-org-two-${runId}`,
    });
    assert.equal(res2.created, true);
    assert.equal(res2.manager.organizationId, res2.organization.id);
    assert.notEqual(res1.organization.id, res2.organization.id);
    createdOrgIds.push(res2.organization.id);

    // Idempotent re-run with same org slug skips cleanly
    const res1Repeat = await seedManagerAccount({
      name: 'Seed Manager One',
      email: seedMgr1Email,
      password: managerPassword,
      orgName: `Seed Org One ${runId}`,
      orgSlug: `seed-org-one-${runId}`,
    });
    assert.equal(res1Repeat.created, false);

    // Attempting to reassign existing manager to another Organization throws
    await assert.rejects(
      () =>
        seedManagerAccount({
          name: 'Seed Manager One',
          email: seedMgr1Email,
          password: managerPassword,
          orgName: `Seed Org Two ${runId}`,
          orgSlug: `seed-org-two-${runId}`,
        }),
      /cannot be reassigned/
    );
  });

  it('10. Includes tokenVersion in JWTs without exposing it and rejects missing/mismatched versions', async () => {
    const loginRes = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: tenantEmail, password: tenantPassword },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.user.tokenVersion, undefined);

    const cookie = extractCookie(loginRes.setCookie);
    const tokenMatch = cookie.match(/(?:^|;\s*)pc_token=([^;]+)/);
    assert.ok(tokenMatch);

    const decoded = jwt.decode(decodeURIComponent(tokenMatch[1]));
    assert.equal(typeof decoded.tokenVersion, 'number');

    const meRes = await request('/api/v1/auth/me', { cookie });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.tokenVersion, undefined);

    // Token missing tokenVersion claim is rejected with 401
    const noVersionToken = jwt.sign(
      { sub: decoded.sub, role: decoded.role },
      env.jwtSecret,
      { algorithm: 'HS256', expiresIn: '1h' }
    );
    const noVersionRes = await request('/api/v1/auth/me', {
      cookie: `pc_token=${noVersionToken}`,
    });
    assert.equal(noVersionRes.status, 401);

    // Token with mismatched tokenVersion is rejected with 401
    const staleToken = signAuthToken({
      id: decoded.sub,
      role: decoded.role,
      tokenVersion: decoded.tokenVersion + 99,
    });
    const staleRes = await request('/api/v1/auth/me', {
      cookie: `pc_token=${staleToken}`,
    });
    assert.equal(staleRes.status, 401);
  });

  it('11. Revokes tokens on logout, blocks replay/concurrent race, and allows re-login across all roles', async () => {
    const tenantBefore = await prisma.user.findUnique({
      where: { email: tenantEmail },
      select: { id: true, tokenVersion: true },
    });

    const loginRes = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: tenantEmail, password: tenantPassword },
    });
    assert.equal(loginRes.status, 200);
    const oldCookie = extractCookie(loginRes.setCookie);

    // Logout increments tokenVersion once
    const logoutRes = await request('/api/v1/auth/logout', {
      method: 'POST',
      cookie: oldCookie,
    });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await prisma.user.findUnique({
      where: { id: tenantBefore.id },
      select: { tokenVersion: true },
    });
    assert.equal(afterLogout.tokenVersion, tenantBefore.tokenVersion + 1);

    // Old token rejected after logout on /auth/me and protected routes
    const replayMe = await request('/api/v1/auth/me', { cookie: oldCookie });
    assert.equal(replayMe.status, 401);

    const replayProtected = await request('/api/v1/complaints', {
      cookie: oldCookie,
    });
    assert.equal(replayProtected.status, 401);

    // Replayed logout with old token does not increment tokenVersion again
    const replayLogout = await request('/api/v1/auth/logout', {
      method: 'POST',
      cookie: oldCookie,
    });
    assert.equal(replayLogout.status, 200);
    const afterReplay = await prisma.user.findUnique({
      where: { id: tenantBefore.id },
      select: { tokenVersion: true },
    });
    assert.equal(afterReplay.tokenVersion, tenantBefore.tokenVersion + 1);

    // Re-login and concurrent logout requests increment tokenVersion safely once
    const reloginRes = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: tenantEmail, password: tenantPassword },
    });
    assert.equal(reloginRes.status, 200);
    const freshCookie = extractCookie(reloginRes.setCookie);

    const [conc1, conc2] = await Promise.all([
      request('/api/v1/auth/logout', { method: 'POST', cookie: freshCookie }),
      request('/api/v1/auth/logout', { method: 'POST', cookie: freshCookie }),
    ]);
    assert.equal(conc1.status, 200);
    assert.equal(conc2.status, 200);

    const afterConcurrent = await prisma.user.findUnique({
      where: { id: tenantBefore.id },
      select: { tokenVersion: true },
    });
    assert.equal(afterConcurrent.tokenVersion, tenantBefore.tokenVersion + 2);

    // Re-login works for TENANT, PROPERTY_MANAGER, and WORKER
    for (const creds of [
      { email: tenantEmail, password: tenantPassword, role: 'TENANT' },
      { email: managerEmail, password: managerPassword, role: 'PROPERTY_MANAGER' },
      { email: workerEmail, password: workerPassword, role: 'WORKER' },
    ]) {
      const resLogin = await request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: creds.email, password: creds.password },
      });
      assert.equal(resLogin.status, 200);
      const roleCookie = extractCookie(resLogin.setCookie);
      const roleMe = await request('/api/v1/auth/me', { cookie: roleCookie });
      assert.equal(roleMe.status, 200);
      assert.equal(roleMe.data.user.role, creds.role);
    }
  });
});
