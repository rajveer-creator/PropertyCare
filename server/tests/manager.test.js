import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

let server;
let baseUrl;

const runId = Date.now();
const managerAEmail = `mgr.a.${runId}@test.propertycare.local`;
const managerBEmail = `mgr.b.${runId}@test.propertycare.local`;
const tenantEmail = `tenant.m.${runId}@test.propertycare.local`;
const workerEmail = `worker.m.${runId}@test.propertycare.local`;
const testPassword = 'TestPassword123!';

const createdEmails = [managerAEmail, managerBEmail, tenantEmail, workerEmail];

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

describe('PropertyCare Manager Dashboard & Property API Suite', () => {
  let managerACookie = '';
  let managerBCookie = '';
  let tenantCookie = '';
  let createdPropertyId = '';
  let orgAId = '';
  let orgBId = '';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const hashedPassword = await bcrypt.hash(testPassword, 12);

    const [orgA, orgB] = await Promise.all([
      prisma.organization.create({
        data: { name: `Org Alpha ${runId}`, slug: `org-alpha-${runId}` },
      }),
      prisma.organization.create({
        data: { name: `Org Beta ${runId}`, slug: `org-beta-${runId}` },
      }),
    ]);
    orgAId = orgA.id;
    orgBId = orgB.id;

    await prisma.user.createMany({
      data: [
        {
          name: 'Manager Alpha',
          email: managerAEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgAId,
        },
        {
          name: 'Manager Beta',
          email: managerBEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgBId,
        },
        {
          name: 'Tenant Member',
          email: tenantEmail,
          password: hashedPassword,
          role: 'TENANT',
        },
      ],
    });

    const loginA = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: managerAEmail, password: testPassword },
    });
    managerACookie = extractCookie(loginA.setCookie);

    const loginB = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: managerBEmail, password: testPassword },
    });
    managerBCookie = extractCookie(loginB.setCookie);

    const loginT = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: tenantEmail, password: testPassword },
    });
    tenantCookie = extractCookie(loginT.setCookie);
  });

  after(async () => {
    if (createdPropertyId) {
      await prisma.property
        .delete({ where: { id: createdPropertyId } })
        .catch(() => {});
    }
    await prisma.user.deleteMany({
      where: { email: { in: createdEmails } },
    });
    await prisma.organization.deleteMany({
      where: { id: { in: [orgAId, orgBId].filter(Boolean) } },
    });
    await prisma.$disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  it('1. Rejects unauthenticated and tenant access to manager dashboard & properties', async () => {
    const unauthDash = await request('/api/v1/dashboard/manager');
    assert.equal(unauthDash.status, 401);

    const tenantDash = await request('/api/v1/dashboard/manager', {
      cookie: tenantCookie,
    });
    assert.equal(tenantDash.status, 403);

    const tenantProps = await request('/api/v1/properties', {
      cookie: tenantCookie,
    });
    assert.equal(tenantProps.status, 403);
  });

  it('2. Creates, edits, and lists manager-owned properties', async () => {
    const createRes = await request('/api/v1/properties', {
      method: 'POST',
      cookie: managerACookie,
      body: {
        name: 'Harborview Lofts',
        address: '100 Waterfront Way, Seattle, WA',
        description: 'Modern waterfront apartments',
      },
    });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.property.name, 'Harborview Lofts');
    createdPropertyId = createRes.data.property.id;

    const listRes = await request('/api/v1/properties', {
      cookie: managerACookie,
    });
    assert.equal(listRes.status, 200);
    assert.ok(listRes.data.properties.some((p) => p.id === createdPropertyId));

    const patchRes = await request(`/api/v1/properties/${createdPropertyId}`, {
      method: 'PATCH',
      cookie: managerACookie,
      body: {
        name: 'Harborview Lofts North',
      },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.property.name, 'Harborview Lofts North');
  });

  it('3. Enforces property ownership across different managers', async () => {
    const otherList = await request('/api/v1/properties', {
      cookie: managerBCookie,
    });
    assert.equal(otherList.status, 200);
    assert.equal(
      otherList.data.properties.some((p) => p.id === createdPropertyId),
      false
    );

    const otherGet = await request(`/api/v1/properties/${createdPropertyId}`, {
      cookie: managerBCookie,
    });
    assert.equal(otherGet.status, 403);

    const otherPatch = await request(`/api/v1/properties/${createdPropertyId}`, {
      method: 'PATCH',
      cookie: managerBCookie,
      body: { name: 'Hijacked Name' },
    });
    assert.equal(otherPatch.status, 403);
  });

  it('4. Assigns registered tenant to property, prevents duplicates, and lists tenants', async () => {
    const addRes = await request(
      `/api/v1/properties/${createdPropertyId}/members`,
      {
        method: 'POST',
        cookie: managerACookie,
        body: { email: tenantEmail },
      }
    );
    assert.equal(addRes.status, 201);
    assert.equal(addRes.data.membership.user.email, tenantEmail);
    assert.equal(addRes.data.membership.user.password, undefined);

    // Duplicate membership rejected
    const dupRes = await request(
      `/api/v1/properties/${createdPropertyId}/members`,
      {
        method: 'POST',
        cookie: managerACookie,
        body: { email: tenantEmail },
      }
    );
    assert.equal(dupRes.status, 409);

    const tenantsRes = await request('/api/v1/users/tenants', {
      cookie: managerACookie,
    });
    assert.equal(tenantsRes.status, 200);
    assert.ok(
      tenantsRes.data.memberships.some(
        (m) =>
          m.user.email === tenantEmail && m.property.id === createdPropertyId
      )
    );
  });

  it('5. Creates and lists maintenance workers without exposing passwords', async () => {
    const workerRes = await request('/api/v1/users/workers', {
      method: 'POST',
      cookie: managerACookie,
      body: {
        name: 'Field Tech One',
        email: workerEmail,
        password: testPassword,
        phone: '+1 555 0177',
      },
    });
    assert.equal(workerRes.status, 201);
    assert.equal(workerRes.data.user.role, 'WORKER');
    assert.equal(workerRes.data.user.password, undefined);

    const listWorkersRes = await request('/api/v1/users/workers', {
      cookie: managerACookie,
    });
    assert.equal(listWorkersRes.status, 200);
    const found = listWorkersRes.data.workers.find(
      (w) => w.email === workerEmail
    );
    assert.ok(found);
    assert.equal(found.password, undefined);
  });

  it('6. Returns accurate manager dashboard summary metrics', async () => {
    const dashRes = await request('/api/v1/dashboard/manager', {
      cookie: managerACookie,
    });
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.data.summary.propertiesCount, 1);
    assert.equal(dashRes.data.summary.tenantsCount, 1);
    assert.ok(dashRes.data.summary.workersCount >= 1);
  });
});
