import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { verifyOrganizations } from '../src/scripts/verifyOrganizations.js';

let server;
let baseUrl;

const runId = Date.now();
const managerAEmail = `iso.mgr.a.${runId}@test.propertycare.local`;
const managerBEmail = `iso.mgr.b.${runId}@test.propertycare.local`;
const workerAEmail = `iso.wrk.a.${runId}@test.propertycare.local`;
const workerBEmail = `iso.wrk.b.${runId}@test.propertycare.local`;
const residentAEmail = `iso.res.a.${runId}@test.propertycare.local`;
const residentBEmail = `iso.res.b.${runId}@test.propertycare.local`;
const testPassword = 'TestPassword123!';

const createdEmails = [
  managerAEmail,
  managerBEmail,
  workerAEmail,
  workerBEmail,
  residentAEmail,
  residentBEmail,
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

describe('PropertyCare Multi-Organization Data Isolation Suite (Step 2.2)', () => {
  let orgAId = '';
  let orgBId = '';
  let managerACookie = '';
  let managerBCookie = '';
  let workerACookie = '';
  let workerBCookie = '';
  let residentACookie = '';
  let residentBCookie = '';

  let workerAId = '';
  let workerBId = '';
  let residentAId = '';
  let residentBId = '';
  let propertyAId = '';
  let propertyBId = '';
  let complaintAId = '';
  let complaintBId = '';
  let taskAId = '';
  let taskBId = '';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const hashedPassword = await bcrypt.hash(testPassword, 12);

    const [orgA, orgB] = await Promise.all([
      prisma.organization.create({
        data: { name: `Iso Org A ${runId}`, slug: `iso-org-a-${runId}` },
      }),
      prisma.organization.create({
        data: { name: `Iso Org B ${runId}`, slug: `iso-org-b-${runId}` },
      }),
    ]);

    orgAId = orgA.id;
    orgBId = orgB.id;

    const [, , wA, wB, rA, rB] = await Promise.all([
      prisma.user.create({
        data: {
          name: 'Iso Manager A',
          email: managerAEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgAId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Iso Manager B',
          email: managerBEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgBId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Iso Worker A',
          email: workerAEmail,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgAId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Iso Worker B',
          email: workerBEmail,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgBId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Iso Resident A',
          email: residentAEmail,
          password: hashedPassword,
          role: 'TENANT',
          organizationId: null,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Iso Resident B',
          email: residentBEmail,
          password: hashedPassword,
          role: 'TENANT',
          organizationId: null,
        },
      }),
    ]);

    workerAId = wA.id;
    workerBId = wB.id;
    residentAId = rA.id;
    residentBId = rB.id;

    const loginResults = await Promise.all([
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: managerAEmail, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: managerBEmail, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: workerAEmail, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: workerBEmail, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: residentAEmail, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: residentBEmail, password: testPassword },
      }),
    ]);

    managerACookie = extractCookie(loginResults[0].setCookie);
    managerBCookie = extractCookie(loginResults[1].setCookie);
    workerACookie = extractCookie(loginResults[2].setCookie);
    workerBCookie = extractCookie(loginResults[3].setCookie);
    residentACookie = extractCookie(loginResults[4].setCookie);
    residentBCookie = extractCookie(loginResults[5].setCookie);

    // Create Property A & Property B and verify organizationId persistence
    const propARes = await request('/api/v1/properties', {
      method: 'POST',
      cookie: managerACookie,
      body: {
        name: 'Org A Tower',
        address: '100 Alpha St',
        description: 'Property in Org A',
      },
    });
    assert.equal(propARes.status, 201);
    propertyAId = propARes.data.property.id;
    assert.equal(propARes.data.property.organizationId, orgAId);

    const propBRes = await request('/api/v1/properties', {
      method: 'POST',
      cookie: managerBCookie,
      body: {
        name: 'Org B Plaza',
        address: '200 Beta Ave',
        description: 'Property in Org B',
      },
    });
    assert.equal(propBRes.status, 201);
    propertyBId = propBRes.data.property.id;
    assert.equal(propBRes.data.property.organizationId, orgBId);

    // Add Resident A to Property A, Resident B to Property B
    const memARes = await request(`/api/v1/properties/${propertyAId}/members`, {
      method: 'POST',
      cookie: managerACookie,
      body: { email: residentAEmail },
    });
    assert.equal(memARes.status, 201);

    const memBRes = await request(`/api/v1/properties/${propertyBId}/members`, {
      method: 'POST',
      cookie: managerBCookie,
      body: { email: residentBEmail },
    });
    assert.equal(memBRes.status, 201);

    // Resident A creates Complaint A, Resident B creates Complaint B
    const compARes = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: residentACookie,
      body: {
        propertyId: propertyAId,
        title: 'Org A Water Leak',
        description: 'Pipe leaking in kitchen of Org A Tower',
        category: 'Plumbing',
        priority: 'HIGH',
      },
    });
    assert.equal(compARes.status, 201);
    complaintAId = compARes.data.complaint.id;
    assert.equal(compARes.data.complaint.organizationId, orgAId);

    const compBRes = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: residentBCookie,
      body: {
        propertyId: propertyBId,
        title: 'Org B Breaker Trip',
        description: 'Main breaker tripping in Org B Plaza',
        category: 'Electrical',
        priority: 'URGENT',
      },
    });
    assert.equal(compBRes.status, 201);
    complaintBId = compBRes.data.complaint.id;
    assert.equal(compBRes.data.complaint.organizationId, orgBId);

    // Assign Complaint A -> Worker A, Complaint B -> Worker B
    const assignARes = await request(
      `/api/v1/manager/complaints/${complaintAId}/assign`,
      {
        method: 'POST',
        cookie: managerACookie,
        body: { workerId: workerAId, notes: 'Org A repair' },
      }
    );
    assert.equal(assignARes.status, 201);
    taskAId = assignARes.data.task.id;
    assert.equal(assignARes.data.task.organizationId, orgAId);

    const assignBRes = await request(
      `/api/v1/manager/complaints/${complaintBId}/assign`,
      {
        method: 'POST',
        cookie: managerBCookie,
        body: { workerId: workerBId, notes: 'Org B repair' },
      }
    );
    assert.equal(assignBRes.status, 201);
    taskBId = assignBRes.data.task.id;
    assert.equal(assignBRes.data.task.organizationId, orgBId);
  });

  after(async () => {
    const users = await prisma.user.findMany({
      where: { email: { in: createdEmails } },
      select: { id: true },
    });
    const userIds = users.map((u) => u.id);

    if (userIds.length > 0) {
      await prisma.feedback.deleteMany({
        where: { userId: { in: userIds } },
      });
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
      await prisma.user.deleteMany({
        where: { id: { in: userIds } },
      });
    }

    await prisma.organization.deleteMany({
      where: { id: { in: [orgAId, orgBId].filter(Boolean) } },
    });

    await prisma.$disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  it('A. Enforces property isolation between Organization A and Organization B', async () => {
    const listA = await request('/api/v1/properties', {
      cookie: managerACookie,
    });
    assert.equal(listA.status, 200);
    assert.ok(listA.data.properties.every((p) => p.organizationId === orgAId));
    assert.ok(!listA.data.properties.some((p) => p.id === propertyBId));

    const readB = await request(`/api/v1/properties/${propertyBId}`, {
      cookie: managerACookie,
    });
    assert.equal(readB.status, 403);

    const updateB = await request(`/api/v1/properties/${propertyBId}`, {
      method: 'PATCH',
      cookie: managerACookie,
      body: { name: 'Hijacked Tower' },
    });
    assert.equal(updateB.status, 403);

    const addMemB = await request(`/api/v1/properties/${propertyBId}/members`, {
      method: 'POST',
      cookie: managerACookie,
      body: { email: residentAEmail },
    });
    assert.equal(addMemB.status, 403);

    const removeMemB = await request(
      `/api/v1/properties/${propertyBId}/members/${residentBId}`,
      {
        method: 'DELETE',
        cookie: managerACookie,
      }
    );
    assert.equal(removeMemB.status, 403);
  });

  it('B. Enforces worker listing and cross-organization task assignment isolation', async () => {
    const workersA = await request('/api/v1/users/workers', {
      cookie: managerACookie,
    });
    assert.equal(workersA.status, 200);
    assert.equal(workersA.data.workers.length, 1);
    assert.equal(workersA.data.workers[0].id, workerAId);
    assert.equal(workersA.data.workers[0].organizationId, orgAId);
    assert.ok(!workersA.data.workers.some((w) => w.id === workerBId));

    // Create a second complaint in Org A to attempt assigning Worker B
    const extraComp = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: residentACookie,
      body: {
        propertyId: propertyAId,
        title: 'Org A Door Lock',
        description: 'Front door lock jammed',
        category: 'Carpentry',
        priority: 'MEDIUM',
      },
    });
    assert.equal(extraComp.status, 201);

    const crossAssign = await request(
      `/api/v1/manager/complaints/${extraComp.data.complaint.id}/assign`,
      {
        method: 'POST',
        cookie: managerACookie,
        body: { workerId: workerBId },
      }
    );
    assert.equal(crossAssign.status, 403);

    // Cross-org reassignment attempt on existing Complaint A -> Worker B
    const crossReassign = await request(
      `/api/v1/manager/complaints/${complaintAId}/assign`,
      {
        method: 'POST',
        cookie: managerACookie,
        body: { workerId: workerBId, reassign: true },
      }
    );
    assert.equal(crossReassign.status, 403);
  });

  it('C. Enforces resident listing isolation by organization', async () => {
    const tenantsA = await request('/api/v1/users/tenants', {
      cookie: managerACookie,
    });
    assert.equal(tenantsA.status, 200);
    assert.ok(tenantsA.data.memberships.some((m) => m.user.id === residentAId));
    assert.ok(
      !tenantsA.data.memberships.some((m) => m.user.id === residentBId)
    );
  });

  it('D. Enforces complaint isolation for managers and residents', async () => {
    const mgrComplaintsA = await request('/api/v1/manager/complaints', {
      cookie: managerACookie,
    });
    assert.equal(mgrComplaintsA.status, 200);
    assert.ok(
      mgrComplaintsA.data.complaints.every((c) => c.organizationId === orgAId)
    );
    assert.ok(
      !mgrComplaintsA.data.complaints.some((c) => c.id === complaintBId)
    );

    const assignOrgBComplaint = await request(
      `/api/v1/manager/complaints/${complaintBId}/assign`,
      {
        method: 'POST',
        cookie: managerACookie,
        body: { workerId: workerAId, reassign: true },
      }
    );
    assert.equal(assignOrgBComplaint.status, 403);

    // Resident A cannot submit a complaint for Property B
    const crossComplaintCreate = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: residentACookie,
      body: {
        propertyId: propertyBId,
        title: 'Cross-org property tamper',
        description: 'Should be blocked by membership check',
        category: 'General',
        priority: 'LOW',
      },
    });
    assert.equal(crossComplaintCreate.status, 403);

    // Resident A cannot read Resident B's complaint
    const crossComplaintRead = await request(
      `/api/v1/complaints/${complaintBId}`,
      {
        cookie: residentACookie,
      }
    );
    assert.equal(crossComplaintRead.status, 403);
  });

  it('E. Enforces task isolation for managers and workers across organizations', async () => {
    const mgrTasksA = await request('/api/v1/manager/tasks', {
      cookie: managerACookie,
    });
    assert.equal(mgrTasksA.status, 200);
    assert.ok(mgrTasksA.data.tasks.every((t) => t.organizationId === orgAId));
    assert.ok(!mgrTasksA.data.tasks.some((t) => t.id === taskBId));

    const workerATasks = await request('/api/v1/worker/tasks', {
      cookie: workerACookie,
    });
    assert.equal(workerATasks.status, 200);
    assert.ok(workerATasks.data.tasks.every((t) => t.organizationId === orgAId));
    assert.ok(!workerATasks.data.tasks.some((t) => t.id === taskBId));

    const workerAReadB = await request(`/api/v1/worker/tasks/${taskBId}`, {
      cookie: workerACookie,
    });
    assert.equal(workerAReadB.status, 403);

    const workerAUpdateB = await request(
      `/api/v1/worker/tasks/${taskBId}/status`,
      {
        method: 'PATCH',
        cookie: workerACookie,
        body: { status: 'IN_PROGRESS' },
      }
    );
    assert.equal(workerAUpdateB.status, 403);
  });

  it('F. Enforces manager dashboard statistics isolation', async () => {
    const dashA = await request('/api/v1/dashboard/manager', {
      cookie: managerACookie,
    });
    assert.equal(dashA.status, 200);
    assert.equal(dashA.data.summary.propertiesCount, 1);
    assert.equal(dashA.data.summary.tenantsCount, 1);
    assert.equal(dashA.data.summary.workersCount, 1);
    assert.equal(dashA.data.summary.tasksCount, 1);
    assert.ok(dashA.data.complaints.every((c) => c.organizationId === orgAId));
    assert.ok(dashA.data.tasks.every((t) => t.organizationId === orgAId));

    const dashB = await request('/api/v1/dashboard/manager', {
      cookie: managerBCookie,
    });
    assert.equal(dashB.status, 200);
    assert.equal(dashB.data.summary.propertiesCount, 1);
    assert.equal(dashB.data.summary.tenantsCount, 1);
    assert.equal(dashB.data.summary.workersCount, 1);
    assert.equal(dashB.data.summary.complaintsCount, 1);
    assert.equal(dashB.data.summary.tasksCount, 1);
  });

  it('G. Rejects client-supplied organizationId tampering on property and complaint creation', async () => {
    const tamperProp = await request('/api/v1/properties', {
      method: 'POST',
      cookie: managerACookie,
      body: {
        name: 'Tampered Building',
        address: '999 Spoof Rd',
        organizationId: orgBId,
      },
    });
    assert.equal(tamperProp.status, 400);

    const tamperComp = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: residentACookie,
      body: {
        propertyId: propertyAId,
        title: 'Tampered Complaint',
        description: 'Attempting to override organizationId via payload',
        category: 'Plumbing',
        priority: 'LOW',
        organizationId: orgBId,
      },
    });
    assert.equal(tamperComp.status, 400);
  });

  it('H. verifyOrganizations reports zero missing or invalid organization references', async () => {
    const report = await verifyOrganizations();
    assert.equal(report.ok, true);
    assert.equal(report.tenantNullOrganizationAllowed, true);
    assert.ok(report.tenantsWithoutOrg >= 1);
    assert.deepEqual(report.missingOrganizationId, {
      managersWithoutOrg: 0,
      workersWithoutOrg: 0,
      propertiesWithoutOrg: 0,
      complaintsWithoutOrg: 0,
      tasksWithoutOrg: 0,
    });
    assert.deepEqual(report.invalidOrganizationReferences, {
      usersInvalidOrg: 0,
      propertiesInvalidOrg: 0,
      complaintsInvalidOrg: 0,
      tasksInvalidOrg: 0,
    });
  });
});
