import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

let server;
let baseUrl;

const runId = Date.now();
const mgrAEmail = `mgr.wf.a.${runId}@test.propertycare.local`;
const mgrBEmail = `mgr.wf.b.${runId}@test.propertycare.local`;
const tenantEmail = `tenant.wf.${runId}@test.propertycare.local`;
const workerAEmail = `worker.wf.a.${runId}@test.propertycare.local`;
const workerBEmail = `worker.wf.b.${runId}@test.propertycare.local`;
const testPassword = 'TestPassword123!';

const createdEmails = [
  mgrAEmail,
  mgrBEmail,
  tenantEmail,
  workerAEmail,
  workerBEmail,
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

describe('PropertyCare Manager Assignment & Worker Execution Suite', () => {
  let mgrACookie = '';
  let mgrBCookie = '';
  let tenantCookie = '';
  let workerACookie = '';
  let workerBCookie = '';

  let tenantId = '';
  let workerAId = '';
  let workerBId = '';
  let propertyAId = '';
  let complaintId = '';
  let taskId = '';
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
        data: { name: `Org WF A ${runId}`, slug: `org-wf-a-${runId}` },
      }),
      prisma.organization.create({
        data: { name: `Org WF B ${runId}`, slug: `org-wf-b-${runId}` },
      }),
    ]);
    orgAId = orgA.id;
    orgBId = orgB.id;

    await prisma.user.createMany({
      data: [
        {
          name: 'Manager WF A',
          email: mgrAEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgAId,
        },
        {
          name: 'Manager WF B',
          email: mgrBEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgBId,
        },
        {
          name: 'Tenant WF',
          email: tenantEmail,
          password: hashedPassword,
          role: 'TENANT',
        },
        {
          name: 'Worker WF A',
          email: workerAEmail,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgAId,
        },
        {
          name: 'Worker WF B',
          email: workerBEmail,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgAId,
        },
      ],
    });

    const users = await prisma.user.findMany({
      where: { email: { in: createdEmails } },
    });
    tenantId = users.find((u) => u.email === tenantEmail).id;
    workerAId = users.find((u) => u.email === workerAEmail).id;
    workerBId = users.find((u) => u.email === workerBEmail).id;

    mgrACookie = extractCookie(
      (
        await request('/api/v1/auth/login', {
          method: 'POST',
          body: { email: mgrAEmail, password: testPassword },
        })
      ).setCookie
    );
    mgrBCookie = extractCookie(
      (
        await request('/api/v1/auth/login', {
          method: 'POST',
          body: { email: mgrBEmail, password: testPassword },
        })
      ).setCookie
    );
    tenantCookie = extractCookie(
      (
        await request('/api/v1/auth/login', {
          method: 'POST',
          body: { email: tenantEmail, password: testPassword },
        })
      ).setCookie
    );
    workerACookie = extractCookie(
      (
        await request('/api/v1/auth/login', {
          method: 'POST',
          body: { email: workerAEmail, password: testPassword },
        })
      ).setCookie
    );
    workerBCookie = extractCookie(
      (
        await request('/api/v1/auth/login', {
          method: 'POST',
          body: { email: workerBEmail, password: testPassword },
        })
      ).setCookie
    );

    const propRes = await request('/api/v1/properties', {
      method: 'POST',
      cookie: mgrACookie,
      body: {
        name: 'Summit View Towers',
        address: '880 Summit Blvd, Denver, CO',
      },
    });
    propertyAId = propRes.data.property.id;

    await request(`/api/v1/properties/${propertyAId}/members`, {
      method: 'POST',
      cookie: mgrACookie,
      body: { email: tenantEmail },
    });

    const compRes = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: tenantCookie,
      body: {
        propertyId: propertyAId,
        title: 'Main hallway lighting flicker',
        description: 'LED ballast in 3rd floor hallway flickers continuously.',
        category: 'Electrical',
        priority: 'HIGH',
      },
    });
    complaintId = compRes.data.complaint.id;
  });

  after(async () => {
    if (propertyAId) {
      await prisma.property
        .delete({ where: { id: propertyAId } })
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

  it('1. Enforces manager complaint listing and ownership', async () => {
    const mgrAList = await request('/api/v1/manager/complaints', {
      cookie: mgrACookie,
    });
    assert.equal(mgrAList.status, 200);
    assert.ok(mgrAList.data.complaints.some((c) => c.id === complaintId));

    const mgrBList = await request('/api/v1/manager/complaints', {
      cookie: mgrBCookie,
    });
    assert.equal(mgrBList.status, 200);
    assert.equal(
      mgrBList.data.complaints.some((c) => c.id === complaintId),
      false
    );

    // Manager B cannot assign Manager A's complaint
    const mgrBAssign = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrBCookie,
        body: { workerId: workerAId },
      }
    );
    assert.equal(mgrBAssign.status, 403);
  });

  it('2. Rejects invalid worker assignment (non-worker role or missing worker)', async () => {
    const nonWorker = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: tenantId },
      }
    );
    assert.equal(nonWorker.status, 400);

    const missingWorker = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: '00000000-0000-4000-8000-000000000000' },
      }
    );
    assert.equal(missingWorker.status, 404);
  });

  it('3. Assigns task to worker, updates complaint to ASSIGNED, and prevents duplicate task', async () => {
    const assignRes = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: {
          workerId: workerAId,
          notes: 'Check breaker panel B first.',
        },
      }
    );

    assert.equal(assignRes.status, 201);
    assert.equal(assignRes.data.task.status, 'ASSIGNED');
    assert.equal(assignRes.data.task.assignedToId, workerAId);
    taskId = assignRes.data.task.id;

    const complaintInDb = await prisma.complaint.findUnique({
      where: { id: complaintId },
    });
    assert.equal(complaintInDb.status, 'ASSIGNED');

    // Duplicate assignment rejected with 409
    const dupRes = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: workerBId },
      }
    );
    assert.equal(dupRes.status, 409);

    // Manager tasks list includes the created task
    const mgrTasks = await request('/api/v1/manager/tasks', {
      cookie: mgrACookie,
    });
    assert.equal(mgrTasks.status, 200);
    assert.ok(mgrTasks.data.tasks.some((t) => t.id === taskId));
  });

  it('4. Enforces worker dashboard access and strict task ownership', async () => {
    const unauth = await request('/api/v1/worker/dashboard');
    assert.equal(unauth.status, 401);

    const tenantForbidden = await request('/api/v1/worker/dashboard', {
      cookie: tenantCookie,
    });
    assert.equal(tenantForbidden.status, 403);

    const workerADash = await request('/api/v1/worker/dashboard', {
      cookie: workerACookie,
    });
    assert.equal(workerADash.status, 200);
    assert.equal(workerADash.data.summary.assignedCount, 1);

    // Worker B sees 0 tasks and cannot view/update Worker A's task
    const workerBTasks = await request('/api/v1/worker/tasks', {
      cookie: workerBCookie,
    });
    assert.equal(workerBTasks.status, 200);
    assert.equal(
      workerBTasks.data.tasks.some((t) => t.id === taskId),
      false
    );

    const workerBDetail = await request(`/api/v1/worker/tasks/${taskId}`, {
      cookie: workerBCookie,
    });
    assert.equal(workerBDetail.status, 403);

    const workerBUpdate = await request(
      `/api/v1/worker/tasks/${taskId}/status`,
      {
        method: 'PATCH',
        cookie: workerBCookie,
        body: { status: 'IN_PROGRESS' },
      }
    );
    assert.equal(workerBUpdate.status, 403);
  });

  it('5. Starts task (IN_PROGRESS) and completes task (COMPLETED -> complaint RESOLVED)', async () => {
    // Cannot jump directly from ASSIGNED to COMPLETED
    const skipRes = await request(`/api/v1/worker/tasks/${taskId}/status`, {
      method: 'PATCH',
      cookie: workerACookie,
      body: { status: 'COMPLETED' },
    });
    assert.equal(skipRes.status, 400);

    // Start task
    const startRes = await request(`/api/v1/worker/tasks/${taskId}/status`, {
      method: 'PATCH',
      cookie: workerACookie,
      body: {
        status: 'IN_PROGRESS',
        notes: 'Isolated circuit and ordered ballast.',
      },
    });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.data.task.status, 'IN_PROGRESS');
    assert.equal(startRes.data.task.complaint.status, 'IN_PROGRESS');

    // Complete task
    const completeRes = await request(
      `/api/v1/worker/tasks/${taskId}/status`,
      {
        method: 'PATCH',
        cookie: workerACookie,
        body: {
          status: 'COMPLETED',
          notes: 'Replaced ballast and verified lighting.',
        },
      }
    );
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.data.task.status, 'COMPLETED');
    assert.ok(completeRes.data.task.completedAt);
    assert.equal(completeRes.data.task.complaint.status, 'RESOLVED');
    assert.ok(completeRes.data.task.complaint.resolvedAt);

    // Completed task cannot be modified further
    const afterComplete = await request(
      `/api/v1/worker/tasks/${taskId}/status`,
      {
        method: 'PATCH',
        cookie: workerACookie,
        body: { status: 'IN_PROGRESS' },
      }
    );
    assert.equal(afterComplete.status, 400);
  });
});
