import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { createComplaintWithDb } from '../src/controllers/complaint.controller.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

let server;
let baseUrl;

const runId = Date.now();
const mgrAEmail = `conc.mgr.a.${runId}@test.propertycare.local`;
const mgrBEmail = `conc.mgr.b.${runId}@test.propertycare.local`;
const wrkA1Email = `conc.wrk.a1.${runId}@test.propertycare.local`;
const wrkA2Email = `conc.wrk.a2.${runId}@test.propertycare.local`;
const wrkBEmail = `conc.wrk.b.${runId}@test.propertycare.local`;
const resAEmail = `conc.res.a.${runId}@test.propertycare.local`;
const testPassword = 'TestPassword123!';

const createdEmails = [
  mgrAEmail,
  mgrBEmail,
  wrkA1Email,
  wrkA2Email,
  wrkBEmail,
  resAEmail,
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

describe('PropertyCare Concurrency & Transaction Safety Suite (Step 2.6)', () => {
  let orgAId = '';
  let orgBId = '';
  let mgrACookie = '';
  let wrkA1Cookie = '';
  let resACookie = '';

  let wrkA1Id = '';
  let wrkA2Id = '';
  let wrkBId = '';
  let propAId = '';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const hashedPassword = await bcrypt.hash(testPassword, 12);

    const [orgA, orgB] = await Promise.all([
      prisma.organization.create({
        data: { name: `Conc Org A ${runId}`, slug: `conc-org-a-${runId}` },
      }),
      prisma.organization.create({
        data: { name: `Conc Org B ${runId}`, slug: `conc-org-b-${runId}` },
      }),
    ]);
    orgAId = orgA.id;
    orgBId = orgB.id;

    const [, , wA1, wA2, wB] = await Promise.all([
      prisma.user.create({
        data: {
          name: 'Conc Manager A',
          email: mgrAEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgAId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Conc Manager B',
          email: mgrBEmail,
          password: hashedPassword,
          role: 'PROPERTY_MANAGER',
          organizationId: orgBId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Conc Worker A1',
          email: wrkA1Email,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgAId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Conc Worker A2',
          email: wrkA2Email,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgAId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Conc Worker B',
          email: wrkBEmail,
          password: hashedPassword,
          role: 'WORKER',
          organizationId: orgBId,
        },
      }),
      prisma.user.create({
        data: {
          name: 'Conc Resident A',
          email: resAEmail,
          password: hashedPassword,
          role: 'TENANT',
          organizationId: null,
        },
      }),
    ]);

    wrkA1Id = wA1.id;
    wrkA2Id = wA2.id;
    wrkBId = wB.id;

    const logins = await Promise.all([
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: mgrAEmail, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: wrkA1Email, password: testPassword },
      }),
      request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: resAEmail, password: testPassword },
      }),
    ]);

    mgrACookie = extractCookie(logins[0].setCookie);
    wrkA1Cookie = extractCookie(logins[1].setCookie);
    resACookie = extractCookie(logins[2].setCookie);

    const propRes = await request('/api/v1/properties', {
      method: 'POST',
      cookie: mgrACookie,
      body: { name: 'Concurrency Tower', address: '100 Atomic Way' },
    });
    assert.equal(propRes.status, 201);
    propAId = propRes.data.property.id;

    const memRes = await request(`/api/v1/properties/${propAId}/members`, {
      method: 'POST',
      cookie: mgrACookie,
      body: { email: resAEmail },
    });
    assert.equal(memRes.status, 201);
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

  it('1. Handles normal assignment, reassignment, duplicate rejection, and cross-org rejection', async () => {
    const compRes = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: resACookie,
      body: {
        propertyId: propAId,
        title: 'Normal Assignment Flow',
        description: 'Testing assignment, reassignment, and cross-org guard',
        category: 'Plumbing',
        priority: 'MEDIUM',
      },
    });
    assert.equal(compRes.status, 201);
    const complaintId = compRes.data.complaint.id;

    const crossOrg = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: wrkBId },
      }
    );
    assert.equal(crossOrg.status, 403);

    const assign1 = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: wrkA1Id, notes: 'First worker' },
      }
    );
    assert.equal(assign1.status, 201);
    const taskId = assign1.data.task.id;
    assert.equal(assign1.data.task.organizationId, orgAId);

    const duplicate = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: wrkA2Id },
      }
    );
    assert.equal(duplicate.status, 409);

    const reassign = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: wrkA2Id, reassign: true, notes: 'Reassigned' },
      }
    );
    assert.equal(reassign.status, 200);
    assert.equal(reassign.data.task.id, taskId);
    assert.equal(reassign.data.task.assignedToId, wrkA2Id);

    const taskCount = await prisma.task.count({ where: { complaintId } });
    assert.equal(taskCount, 1);
  });

  it('2. Prevents duplicate task creation under simultaneous assignment requests', async () => {
    const compRes = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: resACookie,
      body: {
        propertyId: propAId,
        title: 'Concurrent Assignment Race',
        description: 'Two simultaneous POST /assign calls must yield one 201 and one 409',
        category: 'Electrical',
        priority: 'HIGH',
      },
    });
    assert.equal(compRes.status, 201);
    const complaintId = compRes.data.complaint.id;

    const [r1, r2] = await Promise.all([
      request(`/api/v1/manager/complaints/${complaintId}/assign`, {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: wrkA1Id, notes: 'Race 1' },
      }),
      request(`/api/v1/manager/complaints/${complaintId}/assign`, {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: wrkA2Id, notes: 'Race 2' },
      }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409]);

    const taskCount = await prisma.task.count({ where: { complaintId } });
    assert.equal(taskCount, 1);

    const dbComplaint = await prisma.complaint.findUnique({
      where: { id: complaintId },
      select: { status: true },
    });
    assert.equal(dbComplaint.status, 'ASSIGNED');
  });

  it('3. Prevents conflicting simultaneous worker status updates and double completion', async () => {
    const compRes = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: resACookie,
      body: {
        propertyId: propAId,
        title: 'Concurrent Worker Status Race',
        description: 'Two simultaneous PATCH /status calls must yield one 200 and one 409',
        category: 'HVAC',
        priority: 'URGENT',
      },
    });
    assert.equal(compRes.status, 201);
    const complaintId = compRes.data.complaint.id;

    const assignRes = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: wrkA1Id },
      }
    );
    assert.equal(assignRes.status, 201);
    const taskId = assignRes.data.task.id;

    // Invalid jump ASSIGNED -> COMPLETED
    const skipRes = await request(`/api/v1/worker/tasks/${taskId}/status`, {
      method: 'PATCH',
      cookie: wrkA1Cookie,
      body: { status: 'COMPLETED' },
    });
    assert.equal(skipRes.status, 400);

    // Simultaneous start (ASSIGNED -> IN_PROGRESS)
    const [s1, s2] = await Promise.all([
      request(`/api/v1/worker/tasks/${taskId}/status`, {
        method: 'PATCH',
        cookie: wrkA1Cookie,
        body: { status: 'IN_PROGRESS', notes: 'Start 1' },
      }),
      request(`/api/v1/worker/tasks/${taskId}/status`, {
        method: 'PATCH',
        cookie: wrkA1Cookie,
        body: { status: 'IN_PROGRESS', notes: 'Start 2' },
      }),
    ]);
    assert.deepEqual([s1.status, s2.status].sort((a, b) => a - b), [200, 409]);

    // Simultaneous complete (IN_PROGRESS -> COMPLETED)
    const [c1, c2] = await Promise.all([
      request(`/api/v1/worker/tasks/${taskId}/status`, {
        method: 'PATCH',
        cookie: wrkA1Cookie,
        body: { status: 'COMPLETED', notes: 'Done 1' },
      }),
      request(`/api/v1/worker/tasks/${taskId}/status`, {
        method: 'PATCH',
        cookie: wrkA1Cookie,
        body: { status: 'COMPLETED', notes: 'Done 2' },
      }),
    ]);
    assert.deepEqual([c1.status, c2.status].sort((a, b) => a - b), [200, 409]);

    // Sequential re-completion rejected
    const repeatComplete = await request(
      `/api/v1/worker/tasks/${taskId}/status`,
      {
        method: 'PATCH',
        cookie: wrkA1Cookie,
        body: { status: 'COMPLETED' },
      }
    );
    assert.equal(repeatComplete.status, 400);

    const [dbTask, dbComplaint] = await Promise.all([
      prisma.task.findUnique({ where: { id: taskId } }),
      prisma.complaint.findUnique({ where: { id: complaintId } }),
    ]);
    assert.equal(dbTask.status, 'COMPLETED');
    assert.ok(dbTask.completedAt);
    assert.equal(dbComplaint.status, 'RESOLVED');
    assert.ok(dbComplaint.resolvedAt);
  });

  it('4. Rolls back transaction cleanly when an inner operation fails', async () => {
    const compRes = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: resACookie,
      body: {
        propertyId: propAId,
        title: 'Rollback Verification',
        description: 'Ensure complaint status stays PENDING if task creation aborts',
        category: 'General',
        priority: 'LOW',
      },
    });
    assert.equal(compRes.status, 201);
    const complaintId = compRes.data.complaint.id;

    await assert.rejects(
      prisma.$transaction(async (tx) => {
        await tx.complaint.updateMany({
          where: { id: complaintId, status: 'PENDING' },
          data: { status: 'ASSIGNED' },
        });
        throw new Error('Simulated mid-transaction failure');
      })
    );

    const dbComplaint = await prisma.complaint.findUnique({
      where: { id: complaintId },
      select: { status: true },
    });
    assert.equal(dbComplaint.status, 'PENDING');
  });

  it('5. Maps Prisma P2002, P2025, and P2034 errors safely without leaking internals', () => {
    const makeMockRes = () => {
      const result = { statusCode: 200, body: null };
      return {
        result,
        status(code) {
          result.statusCode = code;
          return this;
        },
        json(payload) {
          result.body = payload;
          return this;
        },
      };
    };

    const res2002 = makeMockRes();
    errorHandler({ code: 'P2002' }, {}, res2002, () => {});
    assert.equal(res2002.result.statusCode, 409);
    assert.equal(res2002.result.body.status, 'error');

    const res2025 = makeMockRes();
    errorHandler({ code: 'P2025' }, {}, res2025, () => {});
    assert.equal(res2025.result.statusCode, 404);
    assert.equal(res2025.result.body.status, 'error');

    const res2034 = makeMockRes();
    errorHandler({ code: 'P2034' }, {}, res2034, () => {});
    assert.equal(res2034.result.statusCode, 409);
    assert.equal(res2034.result.body.status, 'error');
  });

  it('6. Rejects IN_PROGRESS and COMPLETED task reassignment with 409 and handles concurrent reassign vs start', async () => {
    const compRes = await request('/api/v1/complaints', {
      method: 'POST',
      cookie: resACookie,
      body: {
        propertyId: propAId,
        title: 'Strict Reassignment Guard Test',
        description: 'Testing IN_PROGRESS and COMPLETED reassignment rejection',
        category: 'Plumbing',
        priority: 'HIGH',
      },
    });
    assert.equal(compRes.status, 201);
    assert.match(compRes.data.complaint.complaintNumber, /^PC-\d{4}-[0-9A-F]{8}$/);
    assert.equal(compRes.data.complaint.organizationId, orgAId);
    const complaintId = compRes.data.complaint.id;

    const assignRes = await request(
      `/api/v1/manager/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: wrkA1Id },
      }
    );
    assert.equal(assignRes.status, 201);
    const taskId = assignRes.data.task.id;

    // Concurrent reassign vs worker starting the task
    const [raceReassign, raceStart] = await Promise.all([
      request(`/api/v1/manager/complaints/${complaintId}/assign`, {
        method: 'POST',
        cookie: mgrACookie,
        body: { workerId: wrkA2Id, reassign: true },
      }),
      request(`/api/v1/worker/tasks/${taskId}/status`, {
        method: 'PATCH',
        cookie: wrkA1Cookie,
        body: { status: 'IN_PROGRESS' },
      }),
    ]);

    assert.deepEqual(
      [raceReassign.status, raceStart.status].sort((a, b) => a - b),
      [200, 409]
    );

    const dbTaskAfterRace = await prisma.task.findUnique({
      where: { id: taskId },
      select: { status: true, assignedToId: true },
    });
    const dbCompAfterRace = await prisma.complaint.findUnique({
      where: { id: complaintId },
      select: { status: true },
    });
    assert.equal(dbTaskAfterRace.status, dbCompAfterRace.status);

    // Ensure task is IN_PROGRESS, then verify reassignment returns 409
    if (dbTaskAfterRace.status === 'ASSIGNED') {
      // Reassigned to wrkA2Id first; test IN_PROGRESS rejection using another task
      const comp2Res = await request('/api/v1/complaints', {
        method: 'POST',
        cookie: resACookie,
        body: {
          propertyId: propAId,
          title: 'Sequential IN_PROGRESS Reassign Guard',
          description: 'Verifying sequential IN_PROGRESS and COMPLETED reassignment 409',
          category: 'Electrical',
          priority: 'MEDIUM',
        },
      });
      assert.equal(comp2Res.status, 201);
      const comp2Id = comp2Res.data.complaint.id;

      const assign2 = await request(
        `/api/v1/manager/complaints/${comp2Id}/assign`,
        {
          method: 'POST',
          cookie: mgrACookie,
          body: { workerId: wrkA1Id },
        }
      );
      assert.equal(assign2.status, 201);
      const task2Id = assign2.data.task.id;

      const start2 = await request(`/api/v1/worker/tasks/${task2Id}/status`, {
        method: 'PATCH',
        cookie: wrkA1Cookie,
        body: { status: 'IN_PROGRESS' },
      });
      assert.equal(start2.status, 200);

      const reassignInProgress = await request(
        `/api/v1/manager/complaints/${comp2Id}/assign`,
        {
          method: 'POST',
          cookie: mgrACookie,
          body: { workerId: wrkA2Id, reassign: true },
        }
      );
      assert.equal(reassignInProgress.status, 409);

      const complete2 = await request(`/api/v1/worker/tasks/${task2Id}/status`, {
        method: 'PATCH',
        cookie: wrkA1Cookie,
        body: { status: 'COMPLETED' },
      });
      assert.equal(complete2.status, 200);

      const reassignCompleted = await request(
        `/api/v1/manager/complaints/${comp2Id}/assign`,
        {
          method: 'POST',
          cookie: mgrACookie,
          body: { workerId: wrkA2Id, reassign: true },
        }
      );
      assert.equal(reassignCompleted.status, 409);
    } else {
      // Task is already IN_PROGRESS; verify sequential reassign returns 409
      const reassignInProgress = await request(
        `/api/v1/manager/complaints/${complaintId}/assign`,
        {
          method: 'POST',
          cookie: mgrACookie,
          body: { workerId: wrkA2Id, reassign: true },
        }
      );
      assert.equal(reassignInProgress.status, 409);

      const complete1 = await request(`/api/v1/worker/tasks/${taskId}/status`, {
        method: 'PATCH',
        cookie: wrkA1Cookie,
        body: { status: 'COMPLETED' },
      });
      assert.equal(complete1.status, 200);

      const reassignCompleted = await request(
        `/api/v1/manager/complaints/${complaintId}/assign`,
        {
          method: 'POST',
          cookie: mgrACookie,
          body: { workerId: wrkA2Id, reassign: true },
        }
      );
      assert.equal(reassignCompleted.status, 409);
    }
  });

  it('7. Retries complaint creation on P2002 collision, caps at 5 attempts with 409, and does not retry non-P2002 errors', async () => {
    const makeMockReq = () => ({
      user: { id: 'tenant-id-1' },
      body: {
        propertyId: propAId,
        title: 'Collision Retry Test',
        description: 'Testing P2002 retry outside transaction',
        category: 'Plumbing',
        priority: 'LOW',
      },
    });
    const makeMockRes = () => {
      const out = { statusCode: 200, body: null };
      return {
        out,
        status(code) {
          out.statusCode = code;
          return this;
        },
        json(payload) {
          out.body = payload;
          return this;
        },
      };
    };

    // Case 1: First P2002 collision retries with a fresh complaintNumber and succeeds (201)
    const seenNumbers = [];
    let attemptCount = 0;
    const fakeDbRetrySuccess = {
      async $transaction(cb) {
        attemptCount += 1;
        return cb({
          propertyMember: {
            findUnique: async () => ({
              id: 'mem-1',
              property: { organizationId: orgAId },
            }),
          },
          complaint: {
            create: async ({ data }) => {
              seenNumbers.push(data.complaintNumber);
              if (attemptCount === 1) {
                const err = new Error('Unique constraint failed');
                err.code = 'P2002';
                throw err;
              }
              return { id: 'comp-ok', ...data };
            },
          },
        });
      },
    };
    const res1 = makeMockRes();
    await createComplaintWithDb(
      makeMockReq(),
      res1,
      (e) => {
        throw e;
      },
      fakeDbRetrySuccess
    );
    assert.equal(attemptCount, 2);
    assert.equal(seenNumbers.length, 2);
    assert.notEqual(seenNumbers[0], seenNumbers[1]);
    assert.equal(res1.out.statusCode, 201);
    assert.equal(res1.out.body.complaint.complaintNumber, seenNumbers[1]);

    // Case 2: Five P2002 collisions return safe 409
    let maxAttemptsCount = 0;
    const fakeDbAllCollide = {
      async $transaction(cb) {
        maxAttemptsCount += 1;
        return cb({
          propertyMember: {
            findUnique: async () => ({
              id: 'mem-1',
              property: { organizationId: orgAId },
            }),
          },
          complaint: {
            create: async () => {
              const err = new Error('Unique constraint failed');
              err.code = 'P2002';
              throw err;
            },
          },
        });
      },
    };
    const res2 = makeMockRes();
    await createComplaintWithDb(
      makeMockReq(),
      res2,
      (e) => {
        throw e;
      },
      fakeDbAllCollide
    );
    assert.equal(maxAttemptsCount, 5);
    assert.equal(res2.out.statusCode, 409);
    assert.equal(res2.out.body.status, 'error');

    // Case 3: Non-P2002 errors are NOT retried
    let nonP2002Attempts = 0;
    let forwardedError = null;
    const fakeDbOtherError = {
      async $transaction() {
        nonP2002Attempts += 1;
        const err = new Error('Connection lost');
        err.code = 'P1001';
        throw err;
      },
    };
    const res3 = makeMockRes();
    await createComplaintWithDb(
      makeMockReq(),
      res3,
      (e) => {
        forwardedError = e;
      },
      fakeDbOtherError
    );
    assert.equal(nonP2002Attempts, 1);
    assert.equal(forwardedError?.code, 'P1001');
  });
});
