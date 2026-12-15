import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

let server;
let baseUrl;

const runId = Date.now();
const managerEmail = `e2e.mgr.${runId}@test.propertycare.local`;
const tenantEmail = `e2e.tenant.${runId}@test.propertycare.local`;
const workerEmail = `e2e.worker.${runId}@test.propertycare.local`;
const password = 'E2ePassword123!';

const createdEmails = [managerEmail, tenantEmail, workerEmail];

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

  const rawText = await res.text();
  let data = {};
  try {
    data = JSON.parse(rawText);
  } catch {
    data = {};
  }

  // Ensure no password hash or plain password is ever leaked in JSON responses
  assert.equal(rawText.includes(password), false);
  assert.equal(/"password"\s*:/.test(rawText), false);

  const setCookie = res.headers.getSetCookie
    ? res.headers.getSetCookie()
    : [];

  return { status: res.status, data, setCookie };
}

describe('PropertyCare 12-Step End-to-End Integration Workflow', () => {
  let propertyId = '';
  let orgId = '';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const hashedPassword = await bcrypt.hash(password, 12);
    const org = await prisma.organization.create({
      data: { name: `Org E2E ${runId}`, slug: `org-e2e-${runId}` },
    });
    orgId = org.id;

    await prisma.user.create({
      data: {
        name: 'E2E Manager',
        email: managerEmail,
        password: hashedPassword,
        role: 'PROPERTY_MANAGER',
        organizationId: orgId,
      },
    });
  });

  after(async () => {
    if (propertyId) {
      await prisma.property
        .delete({ where: { id: propertyId } })
        .catch(() => {});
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

  it('executes the complete 12-step PropertyCare lifecycle end-to-end', async () => {
    // Manager logs in
    const mgrLogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: managerEmail, password },
    });
    assert.equal(mgrLogin.status, 200);
    assert.equal(mgrLogin.data.user.role, 'PROPERTY_MANAGER');
    const mgrCookie = extractCookie(mgrLogin.setCookie);

    // 1. Manager creates a property
    const propRes = await request('/api/v1/properties', {
      method: 'POST',
      cookie: mgrCookie,
      body: {
        name: 'E2E Grandview Court',
        address: '500 Grandview Ave, Chicago, IL',
        description: 'Residential mid-rise',
      },
    });
    assert.equal(propRes.status, 201);
    propertyId = propRes.data.property.id;

    // 2. Tenant registers
    const regRes = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        name: 'E2E Tenant',
        email: tenantEmail,
        password,
        phone: '+1 555 0111',
      },
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.data.user.role, 'TENANT');
    const tenantCookie = extractCookie(regRes.setCookie);

    // 3. Manager adds tenant to the property
    const addMemberRes = await request(
      `/api/v1/properties/${propertyId}/members`,
      {
        method: 'POST',
        cookie: mgrCookie,
        body: { email: tenantEmail },
      }
    );
    assert.equal(addMemberRes.status, 201);

    // 4. Manager creates a maintenance worker
    const createWorkerRes = await request('/api/v1/users/workers', {
      method: 'POST',
      cookie: mgrCookie,
      body: {
        name: 'E2E Worker',
        email: workerEmail,
        password,
        phone: '+1 555 0222',
      },
    });
    assert.equal(createWorkerRes.status, 201);
    assert.equal(createWorkerRes.data.user.role, 'WORKER');
    const workerId = createWorkerRes.data.user.id;

    // 5. Tenant submits a complaint
    const submitCompRes = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: tenantCookie,
      body: {
        propertyId,
        title: 'Radiator valve leaking steam',
        description: 'Steam escaping from living room radiator valve.',
        category: 'HVAC',
        priority: 'URGENT',
      },
    });
    assert.equal(submitCompRes.status, 201);
    assert.equal(submitCompRes.data.complaint.status, 'PENDING');
    const complaintId = submitCompRes.data.complaint.id;

    // 6. Manager views the complaint
    const mgrComplaintsRes = await request('/api/v1/manager/complaints', {
      cookie: mgrCookie,
    });
    assert.equal(mgrComplaintsRes.status, 200);
    assert.ok(
      mgrComplaintsRes.data.complaints.some((c) => c.id === complaintId)
    );

    // 7. Manager assigns the worker
    const assignRes = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrCookie,
        body: {
          workerId,
          notes: 'Bring 3/4 inch brass valve.',
        },
      }
    );
    assert.equal(assignRes.status, 201);
    assert.equal(assignRes.data.task.status, 'ASSIGNED');
    const taskId = assignRes.data.task.id;

    // 8. Worker logs in and views the assigned task
    const workerLogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: workerEmail, password },
    });
    assert.equal(workerLogin.status, 200);
    assert.equal(workerLogin.data.user.role, 'WORKER');
    const workerCookie = extractCookie(workerLogin.setCookie);

    const workerTaskRes = await request(`/api/v1/worker/tasks/${taskId}`, {
      cookie: workerCookie,
    });
    assert.equal(workerTaskRes.status, 200);
    assert.equal(workerTaskRes.data.task.complaint.id, complaintId);

    // 9. Worker starts the task
    const startRes = await request(`/api/v1/worker/tasks/${taskId}/status`, {
      method: 'PATCH',
      cookie: workerCookie,
      body: {
        status: 'IN_PROGRESS',
        notes: 'Shut off radiator supply.',
      },
    });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.data.task.status, 'IN_PROGRESS');
    assert.equal(startRes.data.task.complaint.status, 'IN_PROGRESS');

    // 10. Worker completes the task
    const completeRes = await request(
      `/api/v1/worker/tasks/${taskId}/status`,
      {
        method: 'PATCH',
        cookie: workerCookie,
        body: {
          status: 'COMPLETED',
          notes: 'Replaced valve and tested pressure.',
        },
      }
    );
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.data.task.status, 'COMPLETED');
    assert.ok(completeRes.data.task.completedAt);

    // 11. Complaint becomes RESOLVED
    assert.equal(completeRes.data.task.complaint.status, 'RESOLVED');
    assert.ok(completeRes.data.task.complaint.resolvedAt);

    // 12. Tenant views the resolved complaint and submits feedback
    const tenantDetailRes = await request(`/api/v1/complaints/${complaintId}`, {
      cookie: tenantCookie,
    });
    assert.equal(tenantDetailRes.status, 200);
    assert.equal(tenantDetailRes.data.complaint.status, 'RESOLVED');

    const feedbackRes = await request(
      `/api/v1/complaints/${complaintId}/feedback`,
      {
        method: 'POST',
        cookie: tenantCookie,
        body: {
          rating: 5,
          comment: 'Fixed promptly with zero mess.',
        },
      }
    );
    assert.equal(feedbackRes.status, 201);
    assert.equal(feedbackRes.data.feedback.rating, 5);

    // Verify /auth/me & logout for all 3 roles
    for (const cookie of [mgrCookie, tenantCookie, workerCookie]) {
      const meRes = await request('/api/v1/auth/me', { cookie });
      assert.equal(meRes.status, 200);
      const logoutRes = await request('/api/v1/auth/logout', {
        method: 'POST',
        cookie,
      });
      assert.equal(logoutRes.status, 200);
    }
  });
});
