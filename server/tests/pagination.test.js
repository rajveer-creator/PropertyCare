import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { createRateLimiter } from '../src/middleware/rateLimiter.js';

let server;
let baseUrl;

const runId = Date.now();
const mgrAEmail = `pag.mgr.a.${runId}@test.propertycare.local`;
const mgrBEmail = `pag.mgr.b.${runId}@test.propertycare.local`;
const wrkA1Email = `pag.wrk.a1.${runId}@test.propertycare.local`;
const wrkA2Email = `pag.wrk.a2.${runId}@test.propertycare.local`;
const wrkBEmail = `pag.wrk.b.${runId}@test.propertycare.local`;
const resAEmail = `pag.res.a.${runId}@test.propertycare.local`;
const resBEmail = `pag.res.b.${runId}@test.propertycare.local`;
const testPassword = 'TestPassword123!';

const createdEmails = [
  mgrAEmail,
  mgrBEmail,
  wrkA1Email,
  wrkA2Email,
  wrkBEmail,
  resAEmail,
  resBEmail,
];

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

describe('PropertyCare Pagination & API Rate Limiting Suite (Step 2.5)', () => {
  let orgAId = '';
  let orgBId = '';
  let mgrACookie = '';
  let mgrBCookie = '';
  let wrkA1Cookie = '';
  let resACookie = '';
  let resBCookie = '';

  let wrkA1Id = '';
  let propAIds = [];
  let propBId = '';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const hashedPassword = await bcrypt.hash(testPassword, 12);

    const [orgA, orgB] = await Promise.all([
      prisma.organization.create({
        data: { name: `Pag Org A ${runId}`, slug: `pag-org-a-${runId}` },
      }),
      prisma.organization.create({
        data: { name: `Pag Org B ${runId}`, slug: `pag-org-b-${runId}` },
      }),
    ]);
    orgAId = orgA.id;
    orgBId = orgB.id;

    const [, , wrkA1] = await Promise.all([
      prisma.user.create({
        data: {
          name: 'Pag Manager A',
          email: mgrAEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgAId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Pag Manager B',
          email: mgrBEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgBId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Pag Worker A1',
          email: wrkA1Email,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgAId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Pag Worker A2',
          email: wrkA2Email,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgAId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Pag Worker B',
          email: wrkBEmail,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgBId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Pag Resident A',
          email: resAEmail,
          password: hashedPassword,
          role: 'TENANT',
          organizationId: null,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Pag Resident B',
          email: resBEmail,
          password: hashedPassword,
          role: 'TENANT',
          organizationId: null,
        },
      }),
    ]);

    wrkA1Id = wrkA1.id;

    const logins = await Promise.all([
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: mgrAEmail, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: mgrBEmail, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: wrkA1Email, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: resAEmail, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: resBEmail, password: testPassword },
      }),
    ]);

    mgrACookie = extractCookie(logins[0].setCookie);
    mgrBCookie = extractCookie(logins[1].setCookie);
    wrkA1Cookie = extractCookie(logins[2].setCookie);
    resACookie = extractCookie(logins[3].setCookie);
    resBCookie = extractCookie(logins[4].setCookie);

    // Create 3 properties in Org A and 1 in Org B
    for (let i = 1; i <= 3; i += 1) {
      const pRes = await request('/api/v1/properties', {
        method: 'POST',
        cookie: mgrACookie,
        body: {
          name: `Pag Building A${i}`,
          address: `${i}00 Pag Alpha St`,
        },
      });
      assert.equal(pRes.status, 201);
      propAIds.push(pRes.data.property.id);

      const mRes = await request(
        `/api/v1/properties/${pRes.data.property.id}/members`,
        {
          method: 'POST',
          cookie: mgrACookie,
          body: { email: resAEmail },
        }
      );
      assert.equal(mRes.status, 201);
    }

    const pBRes = await request('/api/v1/properties', {
      method: 'POST',
      cookie: mgrBCookie,
      body: { name: 'Pag Building B1', address: '900 Pag Beta Ave' },
    });
    assert.equal(pBRes.status, 201);
    propBId = pBRes.data.property.id;

    await request(`/api/v1/properties/${propBId}/members`, {
      method: 'POST',
      cookie: mgrBCookie,
      body: { email: resBEmail },
    });

    // Create 3 complaints in Org A (assigned to Worker A1) and 1 in Org B
    for (let i = 1; i <= 3; i += 1) {
      const cRes = await request('/api/v1/complaints', {
        method: 'POST',
        cookie: resACookie,
        body: {
          propertyId: propAIds[0],
          title: `Pag Complaint A${i}`,
          description: `Detailed issue description number ${i} for pagination`,
          category: 'Plumbing',
          priority: 'MEDIUM',
        },
      });
      assert.equal(cRes.status, 201);

      const aRes = await request(
        `/api/v1/manager/complaints/${cRes.data.complaint.id}/assign`,
        {
          method: 'POST',
          cookie: mgrACookie,
          body: { workerId: wrkA1Id },
        }
      );
      assert.equal(aRes.status, 201);
    }

    await request('/api/v1/complaints', {
      method: 'POST',
      cookie: resBCookie,
      body: {
        propertyId: propBId,
        title: 'Pag Complaint B1',
        description: 'Organization B complaint that must stay isolated',
        category: 'Electrical',
        priority: 'HIGH',
      },
    });
  });

  after(async () => {
    const users = await prisma.user.findMany({
      where: { email: { in: createdEmails } },
      select: { id: true },
    });
    const userIds = users.map((u) => u.id);

    if (userIds.length > 0) {
      await prisma.feedback.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.task.deleteMany({
        where: {
          OR: [
            { assignedById: { in: userIds } },
            { assignedToId: { in: userIds } },
          ],
        },
      });
      await prisma.complaint.deleteMany({
        where: { createdById: { in: userIds } },
      });
      await prisma.propertyMember.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.property.deleteMany({
        where: { managerId: { in: userIds } },
      });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }

    await prisma.organization.deleteMany({
      where: { id: { in: [orgAId, orgBId].filter(Boolean) } },
    });
    await prisma.$disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  it('1. Applies default page (1) and limit (20) with pagination metadata', async () => {
    const res = await request('/api/v1/properties', { cookie: mgrACookie });
    assert.equal(res.status, 200);
    assert.equal(res.data.pagination.page, 1);
    assert.equal(res.data.pagination.limit, 20);
    assert.equal(res.data.pagination.total, 3);
    assert.equal(res.data.pagination.totalPages, 1);
    assert.equal(res.data.pagination.hasNextPage, false);
    assert.equal(res.data.pagination.hasPreviousPage, false);
    assert.equal(res.data.properties.length, 3);
    assert.equal(res.data.data.length, 3);
  });

  it('2. Supports custom page and limit with deterministic non-overlapping pages', async () => {
    const page1 = await request('/api/v1/properties?page=1&limit=2', {
      cookie: mgrACookie,
    });
    assert.equal(page1.status, 200);
    assert.equal(page1.data.properties.length, 2);
    assert.equal(page1.data.pagination.total, 3);
    assert.equal(page1.data.pagination.totalPages, 2);
    assert.equal(page1.data.pagination.hasNextPage, true);
    assert.equal(page1.data.pagination.hasPreviousPage, false);

    const page2 = await request('/api/v1/properties?page=2&limit=2', {
      cookie: mgrACookie,
    });
    assert.equal(page2.status, 200);
    assert.equal(page2.data.properties.length, 1);
    assert.equal(page2.data.pagination.hasNextPage, false);
    assert.equal(page2.data.pagination.hasPreviousPage, true);

    const page1Ids = new Set(page1.data.properties.map((p) => p.id));
    assert.equal(page1Ids.has(page2.data.properties[0].id), false);
  });

  it('3. Supports maximum limit of 100 and caps larger limits to 100', async () => {
    const exactMax = await request('/api/v1/properties?page=1&limit=100', {
      cookie: mgrACookie,
    });
    assert.equal(exactMax.status, 200);
    assert.equal(exactMax.data.pagination.limit, 100);

    const overMax = await request('/api/v1/properties?page=1&limit=250', {
      cookie: mgrACookie,
    });
    assert.equal(overMax.status, 200);
    assert.equal(overMax.data.pagination.limit, 100);
  });

  it('4. Rejects invalid negative, zero, and non-numeric pagination values with 400', async () => {
    const negPage = await request('/api/v1/properties?page=-1', {
      cookie: mgrACookie,
    });
    assert.equal(negPage.status, 400);

    const zeroLimit = await request('/api/v1/properties?limit=0', {
      cookie: mgrACookie,
    });
    assert.equal(zeroLimit.status, 400);

    const alphaPage = await request('/api/v1/properties?page=abc', {
      cookie: mgrACookie,
    });
    assert.equal(alphaPage.status, 400);

    const floatLimit = await request('/api/v1/properties?limit=1.5', {
      cookie: mgrACookie,
    });
    assert.equal(floatLimit.status, 400);
  });

  it('5. Handles empty out-of-range pages cleanly', async () => {
    const res = await request('/api/v1/properties?page=99&limit=2', {
      cookie: mgrACookie,
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.properties.length, 0);
    assert.equal(res.data.pagination.total, 3);
    assert.equal(res.data.pagination.totalPages, 2);
    assert.equal(res.data.pagination.hasNextPage, false);
    assert.equal(res.data.pagination.hasPreviousPage, true);
  });

  it('6. Enforces pagination and organization isolation across all manager, resident, and worker list endpoints', async () => {
    const [
      mgrWorkers,
      mgrTenants,
      mgrComplaints,
      mgrTasks,
      resProperties,
      resComplaints,
      wrkTasks,
    ] = await Promise.all([
      request('/api/v1/users/workers?page=1&limit=1', { cookie: mgrACookie }),
      request('/api/v1/users/tenants?page=1&limit=2', { cookie: mgrACookie }),
      request('/api/v1/manager/complaints?page=1&limit=2', { cookie: mgrACookie }),
      request('/api/v1/manager/tasks?page=1&limit=2', { cookie: mgrACookie }),
      request('/api/v1/tenant/properties?page=1&limit=2', { cookie: resACookie }),
      request('/api/v1/complaints?page=1&limit=2', { cookie: resACookie }),
      request('/api/v1/worker/tasks?page=1&limit=2', { cookie: wrkA1Cookie }),
    ]);

    assert.equal(mgrWorkers.status, 200);
    assert.equal(mgrWorkers.data.pagination.total, 2);
    assert.equal(mgrWorkers.data.workers.length, 1);
    assert.ok(mgrWorkers.data.workers.every((w) => w.organizationId === orgAId));

    assert.equal(mgrTenants.status, 200);
    assert.equal(mgrTenants.data.pagination.total, 3);
    assert.equal(mgrTenants.data.memberships.length, 2);

    assert.equal(mgrComplaints.status, 200);
    assert.equal(mgrComplaints.data.pagination.total, 3);
    assert.equal(mgrComplaints.data.complaints.length, 2);
    assert.ok(mgrComplaints.data.complaints.every((c) => c.organizationId === orgAId));

    assert.equal(mgrTasks.status, 200);
    assert.equal(mgrTasks.data.pagination.total, 3);
    assert.equal(mgrTasks.data.tasks.length, 2);
    assert.ok(mgrTasks.data.tasks.every((t) => t.organizationId === orgAId));

    assert.equal(resProperties.status, 200);
    assert.equal(resProperties.data.pagination.total, 3);
    assert.equal(resProperties.data.properties.length, 2);
    assert.ok(!resProperties.data.properties.some((p) => p.id === propBId));

    assert.equal(resComplaints.status, 200);
    assert.equal(resComplaints.data.pagination.total, 3);
    assert.equal(resComplaints.data.complaints.length, 2);

    assert.equal(wrkTasks.status, 200);
    assert.equal(wrkTasks.data.pagination.total, 3);
    assert.equal(wrkTasks.data.tasks.length, 2);
    assert.ok(wrkTasks.data.tasks.every((t) => t.organizationId === orgAId));
  });

  it('7. Enforces HTTP 429 rate limiting via createRateLimiter while keeping /health unthrottled', async () => {
    const miniApp = express();
    miniApp.use(
      '/limited',
      createRateLimiter({
        windowMs: 60_000,
        max: 2,
        message: 'Rate limit exceeded for test',
      }),
      (_req, res) => res.status(200).json({ status: 'ok' })
    );

    const miniServer = http.createServer(miniApp);
    await new Promise((resolve) => miniServer.listen(0, '127.0.0.1', resolve));
    const { port } = miniServer.address();
    const miniUrl = `http://127.0.0.1:${port}`;

    try {
      const r1 = await fetch(`${miniUrl}/limited`);
      const r2 = await fetch(`${miniUrl}/limited`);
      const r3 = await fetch(`${miniUrl}/limited`);

      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(r3.status, 429);
      const r3Body = await r3.json();
      assert.equal(r3Body.status, 'error');
      assert.equal(r3Body.message, 'Rate limit exceeded for test');

      // Health endpoint on main app remains accessible
      const healthRes = await request('/api/v1/health');
      assert.equal(healthRes.status, 200);
    } finally {
      await new Promise((resolve) => miniServer.close(resolve));
    }
  });
});
