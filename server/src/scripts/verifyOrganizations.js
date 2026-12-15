import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '../config/prisma.js';

/**
 * Read-only verification script for organization ownership and referential integrity.
 * Uses raw SQL for NULL checks on non-nullable Prisma columns.
 */
export async function verifyOrganizations(db = prisma) {
  const [
    organizationsCount,
    usersCount,
    propertiesCount,
    complaintsCount,
    tasksCount,
    membersCount,
    feedbacksCount,
    managersWithoutOrg,
    workersWithoutOrg,
    tenantsWithoutOrg,
    nullRows,
    invalidRefRows,
  ] = await Promise.all([
    db.organization.count(),
    db.user.count(),
    db.property.count(),
    db.complaint.count(),
    db.task.count(),
    db.propertyMember.count(),
    db.feedback.count(),
    db.user.count({
      where: { role: 'PROPERTY_MANAGER', organizationId: null },
    }),
    db.user.count({
      where: { role: 'WORKER', organizationId: null },
    }),
    db.user.count({
      where: { role: 'TENANT', organizationId: null },
    }),
    db.$queryRaw`
      SELECT
        (SELECT COUNT(*)::int FROM "properties" WHERE "organizationId" IS NULL) AS "propertiesWithoutOrg",
        (SELECT COUNT(*)::int FROM "complaints" WHERE "organizationId" IS NULL) AS "complaintsWithoutOrg",
        (SELECT COUNT(*)::int FROM "tasks" WHERE "organizationId" IS NULL) AS "tasksWithoutOrg"
    `,
    db.$queryRaw`
      SELECT
        (SELECT COUNT(*)::int FROM "users" u LEFT JOIN "organizations" o ON u."organizationId" = o."id" WHERE u."organizationId" IS NOT NULL AND o."id" IS NULL) AS "usersInvalidOrg",
        (SELECT COUNT(*)::int FROM "properties" p LEFT JOIN "organizations" o ON p."organizationId" = o."id" WHERE o."id" IS NULL) AS "propertiesInvalidOrg",
        (SELECT COUNT(*)::int FROM "complaints" c LEFT JOIN "organizations" o ON c."organizationId" = o."id" WHERE o."id" IS NULL) AS "complaintsInvalidOrg",
        (SELECT COUNT(*)::int FROM "tasks" t LEFT JOIN "organizations" o ON t."organizationId" = o."id" WHERE o."id" IS NULL) AS "tasksInvalidOrg"
    `,
  ]);

  const nullCounts = nullRows[0] || {
    propertiesWithoutOrg: 0,
    complaintsWithoutOrg: 0,
    tasksWithoutOrg: 0,
  };
  const invalidCounts = invalidRefRows[0] || {
    usersInvalidOrg: 0,
    propertiesInvalidOrg: 0,
    complaintsInvalidOrg: 0,
    tasksInvalidOrg: 0,
  };

  const missingOrganizationId = {
    managersWithoutOrg,
    workersWithoutOrg,
    propertiesWithoutOrg: Number(nullCounts.propertiesWithoutOrg),
    complaintsWithoutOrg: Number(nullCounts.complaintsWithoutOrg),
    tasksWithoutOrg: Number(nullCounts.tasksWithoutOrg),
  };

  const invalidOrganizationReferences = {
    usersInvalidOrg: Number(invalidCounts.usersInvalidOrg),
    propertiesInvalidOrg: Number(invalidCounts.propertiesInvalidOrg),
    complaintsInvalidOrg: Number(invalidCounts.complaintsInvalidOrg),
    tasksInvalidOrg: Number(invalidCounts.tasksInvalidOrg),
  };

  const ok =
    Object.values(missingOrganizationId).every((count) => count === 0) &&
    Object.values(invalidOrganizationReferences).every((count) => count === 0);

  return {
    ok,
    counts: {
      organizationsCount,
      usersCount,
      propertiesCount,
      complaintsCount,
      tasksCount,
      membersCount,
      feedbacksCount,
    },
    tenantNullOrganizationAllowed: true,
    tenantsWithoutOrg,
    missingOrganizationId,
    invalidOrganizationReferences,
  };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    const report = await verifyOrganizations();
    console.log('[Verify Organizations]', JSON.stringify(report, null, 2));
    if (!report.ok) {
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}
