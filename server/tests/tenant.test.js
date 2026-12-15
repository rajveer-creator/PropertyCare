import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

let server;
let baseUrl;

const runId = Date.now();
const managerEmail = `mgr.t.${runId}@test.propertycare.local`;
const tenantAEmail = `tenant.a.${runId}@test.propertycare.local`;
const tenantBEmail = `tenant.b.${runId}@test.propertycare.local`;
const testPassword = 'TestPassword123!';

const createdEmails = [managerEmail, tenantAEmail, tenantBEmail];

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

describe('PropertyCare Tenant Dashboard & Complaint API Suite', () => {
  let managerCookie = '';
  let tenantACookie = '';
  let tenantBCookie = '';
  let propertyAId = '';
  let propertyBId = '';
  let complaintId = '';
  let orgId = '';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const hashedPassword = await bcrypt.hash(testPassword, 12);

    const org = await prisma.organization.create({
      data: { name: `Org TenantSuite ${runId}`, slug: `org-tenant-${runId}` },
    });
    orgId = org.id;

    await prisma.user.createMany({
      data: [
        {
          name: 'Manager TenantSuite',
          email: managerEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgId,
        },
        {
          name: 'Tenant A',
          email: tenantAEmail,
          password: hashedPassword,
          role: 'TENANT',
        },
        {
          name: 'Tenant B',
          email: tenantBEmail,
          password: hashedPassword,
          role: 'TENANT',
        },
      ],
    });

    const loginM = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: managerEmail, password: testPassword },
    });
    managerCookie = extractCookie(loginM.setCookie);

    const loginA = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: tenantAEmail, password: testPassword },
    });
    tenantACookie = extractCookie(loginA.setCookie);

    const loginB = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: tenantBEmail, password: testPassword },
    });
    tenantBCookie = extractCookie(loginB.setCookie);

    // Create two properties and assign Tenant A only to Property A
    const propARes = await request('/api/v1/properties', {
      method: 'POST',
      cookie: managerCookie,
      body: {
        name: 'Cedar Crest Apts',
        address: '10 Cedar Ave, Portland, OR',
      },
    });
    propertyAId = propARes.data.property.id;

    const propBRes = await request('/api/v1/properties', {
      method: 'POST',
      cookie: managerCookie,
      body: {
        name: 'Maple Ridge Apts',
        address: '20 Maple Ave, Portland, OR',
      },
    });
    propertyBId = propBRes.data.property.id;

    await request(`/api/v1/properties/${propertyAId}/members`, {
      method: 'POST',
      cookie: managerCookie,
      body: { email: tenantAEmail },
    });
  });

  after(async () => {
    for (const pid of [propertyAId, propertyBId]) {
      if (pid) {
        await prisma.property.delete({ where: { id: pid } }).catch(() => {});
      }
    }
    await prisma.user.deleteMany({
      where: { email: { in: createdEmails } },
    });
    if (orgId) {
      await prisma.organization.delete({ where: { id: orgId } }).catch(() => {});
    }
    await prisma.$disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  it('1. Allows authenticated tenant dashboard access and rejects unauthorized roles', async () => {
    const unauth = await request('/api/v1/tenant/dashboard');
    assert.equal(unauth.status, 401);

    const mgrRes = await request('/api/v1/tenant/dashboard', {
      cookie: managerCookie,
    });
    assert.equal(mgrRes.status, 403);

    const tenantRes = await request('/api/v1/tenant/dashboard', {
      cookie: tenantACookie,
    });
    assert.equal(tenantRes.status, 200);
    assert.equal(tenantRes.data.summary.propertiesCount, 1);
    assert.equal(tenantRes.data.properties[0].id, propertyAId);
  });

  it('2. Blocks complaint submission for a property where tenant is not a member', async () => {
    const res = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: tenantACookie,
      body: {
        propertyId: propertyBId,
        title: 'Unauthorized Property Complaint',
        description: 'Testing membership enforcement on property B.',
        category: 'Plumbing',
        priority: 'HIGH',
      },
    });

    assert.equal(res.status, 403);
    assert.equal(res.data.status, 'error');
  });

  it('3. Creates a complaint for an assigned property', async () => {
    const res = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: tenantACookie,
      body: {
        propertyId: propertyAId,
        title: 'Water heater pressure drop',
        description: 'Hot water runs cold after 2 minutes in unit 3B.',
        category: 'Plumbing',
        priority: 'HIGH',
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.complaint.status, 'PENDING');
    assert.ok(res.data.complaint.complaintNumber.startsWith('PC-'));
    complaintId = res.data.complaint.id;
  });

  it('4. Lists only own complaints and blocks cross-tenant complaint access', async () => {
    const listA = await request('/api/v1/complaints', { cookie: tenantACookie });
    assert.equal(listA.status, 200);
    assert.ok(listA.data.complaints.some((c) => c.id === complaintId));

    const listB = await request('/api/v1/complaints', { cookie: tenantBCookie });
    assert.equal(listB.status, 200);
    assert.equal(
      listB.data.complaints.some((c) => c.id === complaintId),
      false
    );

    const detailB = await request(`/api/v1/complaints/${complaintId}`, {
      cookie: tenantBCookie,
    });
    assert.equal(detailB.status, 403);
  });

  it('5. Enforces feedback validation, resolved status, ownership, and duplicate prevention', async () => {
    // Rating out of range -> 400
    const badRating = await request(
      `/api/v1/complaints/${complaintId}/feedback`,
      {
        method: 'POST',
        cookie: tenantACookie,
        body: { rating: 6, comment: 'Too high' },
      }
    );
    assert.equal(badRating.status, 400);

    // Not yet resolved -> 400
    const notResolved = await request(
      `/api/v1/complaints/${complaintId}/feedback`,
      {
        method: 'POST',
        cookie: tenantACookie,
        body: { rating: 5, comment: 'Premature feedback' },
      }
    );
    assert.equal(notResolved.status, 400);

    // Mark complaint RESOLVED in DB for feedback test
    await prisma.complaint.update({
      where: { id: complaintId },
      data: { status: 'RESOLVED', resolvedAt: new Date() },
    });

    // Cross-tenant feedback rejected -> 403
    const otherTenantFb = await request(
      `/api/v1/complaints/${complaintId}/feedback`,
      {
        method: 'POST',
        cookie: tenantBCookie,
        body: { rating: 4 },
      }
    );
    assert.equal(otherTenantFb.status, 403);

    // Valid feedback -> 201
    const okFb = await request(`/api/v1/complaints/${complaintId}/feedback`, {
      method: 'POST',
      cookie: tenantACookie,
      body: { rating: 5, comment: 'Quick and clean repair.' },
    });
    assert.equal(okFb.status, 201);
    assert.equal(okFb.data.feedback.rating, 5);

    // Duplicate feedback -> 409
    const dupFb = await request(`/api/v1/complaints/${complaintId}/feedback`, {
      method: 'POST',
      cookie: tenantACookie,
      body: { rating: 4, comment: 'Second attempt' },
    });
    assert.equal(dupFb.status, 409);
  });
});
