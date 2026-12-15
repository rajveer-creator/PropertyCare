import 'dotenv/config';
import { prisma } from '../config/prisma.js';

const RETIRED_UNASSIGNED_WORKER_EMAIL = 'amit.worker01@gmail.com';

function slugify(input, suffix) {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'org'}-${suffix.slice(0, 8)}`;
}

/**
 * Idempotent Phase 1 backfill script.
 * - Safely removes confirmed unused worker `amit.worker01@gmail.com` only if it has zero relations.
 * - Creates one Organization per PROPERTY_MANAGER.
 * - Links properties, complaints, tasks, and unambiguously assignable workers.
 * - Stops without guessing if any other worker's organization is ambiguous.
 */
async function backfillOrganizations() {
  const result = await prisma.$transaction(async (tx) => {
    let removedWorkers = 0;

    // 1. Safely remove explicitly retired unassigned worker if still present
    const retiredWorker = await tx.user.findUnique({
      where: { email: RETIRED_UNASSIGNED_WORKER_EMAIL },
      select: {
        id: true,
        email: true,
        role: true,
        _count: {
          select: {
            managedProperties: true,
            memberships: true,
            complaintsCreated: true,
            tasksAssignedBy: true,
            tasksAssignedTo: true,
            feedbacks: true,
          },
        },
      },
    });

    if (retiredWorker) {
      if (retiredWorker.role !== 'WORKER') {
        throw new Error(
          `Refusing to delete ${retiredWorker.email}: expected role WORKER, found ${retiredWorker.role}`
        );
      }

      const totalRelations = Object.values(retiredWorker._count).reduce(
        (sum, count) => sum + count,
        0
      );

      if (totalRelations > 0) {
        throw new Error(
          `Refusing to delete ${retiredWorker.email}: user still has ${totalRelations} related record(s)`
        );
      }

      await tx.user.delete({
        where: { id: retiredWorker.id },
      });
      removedWorkers = 1;
    }

    // 2. Create one Organization per existing PROPERTY_MANAGER
    const managers = await tx.user.findMany({
      where: { role: 'PROPERTY_MANAGER' },
      select: { id: true, name: true, email: true, organizationId: true },
    });

    let orgsCreated = 0;
    const managerOrgMap = new Map();

    for (const mgr of managers) {
      if (mgr.organizationId) {
        managerOrgMap.set(mgr.id, mgr.organizationId);
        continue;
      }

      const org = await tx.organization.create({
        data: {
          name: `${mgr.name} Organization`,
          slug: slugify(mgr.name, mgr.id),
        },
        select: { id: true, name: true, slug: true },
      });

      await tx.user.update({
        where: { id: mgr.id },
        data: { organizationId: org.id },
      });

      managerOrgMap.set(mgr.id, org.id);
      orgsCreated += 1;
    }

    // 3. Link properties to their manager's organization
    const properties = await tx.property.findMany({
      select: { id: true, managerId: true, organizationId: true },
    });

    let propertiesUpdated = 0;
    const propertyOrgMap = new Map();

    for (const prop of properties) {
      const orgId = prop.organizationId || managerOrgMap.get(prop.managerId);
      if (!orgId) {
        throw new Error(
          `Property ${prop.id} has manager ${prop.managerId} without an organization.`
        );
      }
      propertyOrgMap.set(prop.id, orgId);

      if (!prop.organizationId) {
        await tx.property.update({
          where: { id: prop.id },
          data: { organizationId: orgId },
        });
        propertiesUpdated += 1;
      }
    }

    // 4. Link complaints to their property's organization
    const complaints = await tx.complaint.findMany({
      select: { id: true, propertyId: true, organizationId: true },
    });

    let complaintsUpdated = 0;
    const complaintOrgMap = new Map();

    for (const comp of complaints) {
      const orgId = comp.organizationId || propertyOrgMap.get(comp.propertyId);
      if (!orgId) {
        throw new Error(
          `Complaint ${comp.id} references property ${comp.propertyId} without an organization.`
        );
      }
      complaintOrgMap.set(comp.id, orgId);

      if (!comp.organizationId) {
        await tx.complaint.update({
          where: { id: comp.id },
          data: { organizationId: orgId },
        });
        complaintsUpdated += 1;
      }
    }

    // 5. Link tasks to their complaint's organization
    const tasks = await tx.task.findMany({
      select: {
        id: true,
        complaintId: true,
        assignedToId: true,
        organizationId: true,
      },
    });

    let tasksUpdated = 0;
    for (const task of tasks) {
      const orgId = task.organizationId || complaintOrgMap.get(task.complaintId);
      if (!orgId) {
        throw new Error(
          `Task ${task.id} references complaint ${task.complaintId} without an organization.`
        );
      }

      if (!task.organizationId) {
        await tx.task.update({
          where: { id: task.id },
          data: { organizationId: orgId },
        });
        tasksUpdated += 1;
      }
    }

    // 6. Link remaining workers only when organization assignment is unambiguous
    const workers = await tx.user.findMany({
      where: { role: 'WORKER' },
      select: {
        id: true,
        email: true,
        organizationId: true,
        tasksAssignedTo: {
          select: {
            complaintId: true,
          },
        },
      },
    });

    let workersUpdated = 0;
    const ambiguousWorkers = [];

    for (const worker of workers) {
      if (worker.organizationId) continue;

      const orgIds = [
        ...new Set(
          worker.tasksAssignedTo
            .map((t) => complaintOrgMap.get(t.complaintId))
            .filter(Boolean)
        ),
      ];

      if (orgIds.length === 1) {
        await tx.user.update({
          where: { id: worker.id },
          data: { organizationId: orgIds[0] },
        });
        workersUpdated += 1;
      } else {
        ambiguousWorkers.push({
          id: worker.id,
          email: worker.email,
          reason:
            orgIds.length === 0
              ? 'Worker has 0 assigned tasks; cannot determine organization unambiguously'
              : `Worker has tasks across ${orgIds.length} organizations`,
        });
      }
    }

    if (ambiguousWorkers.length > 0) {
      const detail = ambiguousWorkers
        .map((w) => `${w.email} (${w.id}): ${w.reason}`)
        .join('; ');
      throw new Error(
        `AMBIGUOUS_WORKERS: Stopping backfill without guessing. ${detail}`
      );
    }

    return {
      removedWorkers,
      orgsCreated,
      propertiesUpdated,
      complaintsUpdated,
      tasksUpdated,
      workersUpdated,
    };
  });

  console.log('[Backfill Organizations] Completed:', result);
}

try {
  await backfillOrganizations();
} catch (err) {
  console.error('[Backfill Organizations] Halted:', err.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
