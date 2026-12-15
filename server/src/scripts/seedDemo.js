import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';

const BCRYPT_SALT_ROUNDS = 12;

const DEMO_BUILDINGS = [
  {
    name: 'Horizon Residency',
    address: '42 Lakeview Avenue, Sector 14',
    description:
      '4-story residential apartment block with 32 units, basement parking, and shared utility shafts.',
  },
  {
    name: 'Maple Heights',
    address: '118 Cedar Park Road, North Block',
    description:
      'Modern mid-rise housing complex with central HVAC, dual elevators, and landscaped courtyard.',
  },
];

const DEMO_RESIDENTS = [
  {
    key: 'resident1',
    name: 'Aarav Sharma',
    email: 'demo.resident1@propertycare.local',
    phone: '+91-9876501001',
    buildingNames: ['Horizon Residency', 'Maple Heights'],
  },
  {
    key: 'resident2',
    name: 'Priya Nair',
    email: 'demo.resident2@propertycare.local',
    phone: '+91-9876501002',
    buildingNames: ['Maple Heights'],
  },
];

const DEMO_WORKERS = [
  {
    key: 'worker1',
    name: 'Rohan Verma',
    email: 'demo.worker1@propertycare.local',
    phone: '+91-9876502001',
  },
  {
    key: 'worker2',
    name: 'Vikram Patel',
    email: 'demo.worker2@propertycare.local',
    phone: '+91-9876502002',
  },
];

function addDays(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/**
 * Idempotently seeds realistic demo buildings, residents, repair staff,
 * repair requests, and tasks inside the existing Organization without
 * modifying or deleting any existing records.
 */
export async function seedDemoData({
  demoPassword = process.env.SEED_DEMO_PASSWORD,
} = {}) {
  if (!demoPassword || typeof demoPassword !== 'string') {
    throw new Error(
      'Missing SEED_DEMO_PASSWORD in environment configuration. Refusing to seed with a hardcoded password.'
    );
  }

  if (demoPassword.length < 8) {
    throw new Error('SEED_DEMO_PASSWORD must be at least 8 characters long.');
  }

  const organizations = await prisma.organization.findMany({
    take: 2,
    orderBy: { createdAt: 'asc' },
    include: {
      users: {
        where: { role: 'PROPERTY_MANAGER' },
        orderBy: { createdAt: 'asc' },
        take: 1,
        select: SAFE_USER_SELECT,
      },
    },
  });

  if (organizations.length === 0) {
    throw new Error(
      'No Organization found in database. Run "npm run seed:manager" first.'
    );
  }

  const organization = organizations[0];
  const manager = organization.users[0];

  if (!manager) {
    throw new Error(
      `No PROPERTY_MANAGER found for organization "${organization.name}". Run "npm run seed:manager" first.`
    );
  }

  const hashedPassword = await bcrypt.hash(demoPassword, BCRYPT_SALT_ROUNDS);

  const summary = {
    organizationId: organization.id,
    buildings: { created: 0, existing: 0 },
    residents: { created: 0, existing: 0 },
    memberships: { created: 0, existing: 0 },
    workers: { created: 0, existing: 0 },
    complaints: { created: 0, existing: 0 },
    tasks: { created: 0, existing: 0 },
  };

  await prisma.$transaction(async (tx) => {
    const propertyMap = new Map();
    for (const building of DEMO_BUILDINGS) {
      let existingProp = await tx.property.findFirst({
        where: {
          organizationId: organization.id,
          managerId: manager.id,
          name: building.name,
        },
        select: { id: true, name: true },
      });

      if (!existingProp) {
        existingProp = await tx.property.create({
          data: {
            name: building.name,
            address: building.address,
            description: building.description,
            managerId: manager.id,
            organizationId: organization.id,
          },
          select: { id: true, name: true },
        });
        summary.buildings.created += 1;
      } else {
        summary.buildings.existing += 1;
      }

      propertyMap.set(building.name, existingProp);
    }

    const residentMap = new Map();
    for (const resSpec of DEMO_RESIDENTS) {
      let existingResident = await tx.user.findUnique({
        where: { email: resSpec.email },
        select: SAFE_USER_SELECT,
      });

      if (!existingResident) {
        existingResident = await tx.user.create({
          data: {
            name: resSpec.name,
            email: resSpec.email,
            password: hashedPassword,
            phone: resSpec.phone,
            role: 'TENANT',
            organizationId: null,
          },
          select: SAFE_USER_SELECT,
        });
        summary.residents.created += 1;
      } else {
        if (existingResident.role !== 'TENANT') {
          throw new Error(
            `Demo email ${resSpec.email} already exists with role ${existingResident.role}`
          );
        }
        summary.residents.existing += 1;
      }

      residentMap.set(resSpec.key, existingResident);

      for (const bName of resSpec.buildingNames) {
        const prop = propertyMap.get(bName);
        if (!prop) continue;

        const existingMembership = await tx.propertyMember.findUnique({
          where: {
            userId_propertyId: {
              userId: existingResident.id,
              propertyId: prop.id,
            },
          },
          select: { id: true },
        });

        if (!existingMembership) {
          await tx.propertyMember.create({
            data: {
              userId: existingResident.id,
              propertyId: prop.id,
            },
          });
          summary.memberships.created += 1;
        } else {
          summary.memberships.existing += 1;
        }
      }
    }

    const workerMap = new Map();
    for (const workerSpec of DEMO_WORKERS) {
      let existingWorker = await tx.user.findUnique({
        where: { email: workerSpec.email },
        select: SAFE_USER_SELECT,
      });

      if (!existingWorker) {
        existingWorker = await tx.user.create({
          data: {
            name: workerSpec.name,
            email: workerSpec.email,
            password: hashedPassword,
            phone: workerSpec.phone,
            role: 'WORKER',
            organizationId: organization.id,
          },
          select: SAFE_USER_SELECT,
        });
        summary.workers.created += 1;
      } else {
        if (
          existingWorker.role !== 'WORKER' ||
          existingWorker.organizationId !== organization.id
        ) {
          throw new Error(
            `Demo worker email ${workerSpec.email} belongs to a different role or organization`
          );
        }
        summary.workers.existing += 1;
      }

      workerMap.set(workerSpec.key, existingWorker);
    }

    const demoComplaints = [
      {
        complaintNumber: 'PC-2026-DEMO0001',
        title: 'Main corridor breaker tripping intermittently',
        description:
          'Third-floor corridor lighting breaker trips every evening around peak load hours and leaves the stairwell dim.',
        category: 'Electrical',
        priority: 'URGENT',
        status: 'PENDING',
        buildingName: 'Horizon Residency',
        residentKey: 'resident1',
        task: null,
      },
      {
        complaintNumber: 'PC-2026-DEMO0002',
        title: 'Lobby HVAC unit blowing warm air',
        description:
          'Ground-floor lobby air conditioning unit runs continuously without cooling; thermostat reads 29C.',
        category: 'HVAC',
        priority: 'HIGH',
        status: 'PENDING',
        buildingName: 'Maple Heights',
        residentKey: 'resident2',
        task: null,
      },
      {
        complaintNumber: 'PC-2026-DEMO0003',
        title: 'Low water pressure in Unit 204 kitchen sink',
        description:
          'Cold water tap flow dropped sharply since yesterday morning; bathroom pressure remains normal.',
        category: 'Plumbing',
        priority: 'HIGH',
        status: 'ASSIGNED',
        buildingName: 'Horizon Residency',
        residentKey: 'resident1',
        task: {
          workerKey: 'worker1',
          status: 'ASSIGNED',
          dueDate: addDays(2),
          notes: 'Inspect shutoff valve and aerator cartridge in Unit 204.',
          completedAt: null,
        },
      },
      {
        complaintNumber: 'PC-2026-DEMO0004',
        title: 'Common laundry dryer overheating cycle',
        description:
          'Dryer #2 stops mid-cycle with a thermal sensor warning after 15 minutes of operation.',
        category: 'Appliance',
        priority: 'MEDIUM',
        status: 'ASSIGNED',
        buildingName: 'Maple Heights',
        residentKey: 'resident2',
        task: {
          workerKey: 'worker2',
          status: 'ASSIGNED',
          dueDate: addDays(3),
          notes: 'Clear exhaust duct lint trap and test thermal cutoff.',
          completedAt: null,
        },
      },
      {
        complaintNumber: 'PC-2026-DEMO0005',
        title: 'Basement stairwell handrail bracket loose',
        description:
          'Upper wall anchor on the B1 stairwell railing has loosened and wobbles when weight is applied.',
        category: 'Structural',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        buildingName: 'Horizon Residency',
        residentKey: 'resident1',
        task: {
          workerKey: 'worker1',
          status: 'IN_PROGRESS',
          dueDate: addDays(1),
          notes: 'Replacing masonry anchors and re-securing steel bracket.',
          completedAt: null,
        },
      },
      {
        complaintNumber: 'PC-2026-DEMO0006',
        title: 'Main gate intercom keypad backlight dim',
        description:
          'Night-time keypad visibility at the Maple Heights pedestrian gate was faint; replacement LED strip installed.',
        category: 'Security',
        priority: 'LOW',
        status: 'RESOLVED',
        resolvedAt: new Date(),
        buildingName: 'Maple Heights',
        residentKey: 'resident2',
        task: {
          workerKey: 'worker2',
          status: 'COMPLETED',
          dueDate: addDays(-1),
          notes: 'Replaced keypad LED module and verified night visibility.',
          completedAt: new Date(),
        },
      },
    ];

    for (const item of demoComplaints) {
      const existingComplaint = await tx.complaint.findUnique({
        where: { complaintNumber: item.complaintNumber },
        select: { id: true },
      });

      if (existingComplaint) {
        summary.complaints.existing += 1;
        if (item.task) {
          summary.tasks.existing += 1;
        }
        continue;
      }

      const property = propertyMap.get(item.buildingName);
      const resident = residentMap.get(item.residentKey);

      const createdComplaint = await tx.complaint.create({
        data: {
          complaintNumber: item.complaintNumber,
          title: item.title,
          description: item.description,
          category: item.category,
          priority: item.priority,
          status: item.status,
          propertyId: property.id,
          createdById: resident.id,
          organizationId: organization.id,
          ...(item.resolvedAt ? { resolvedAt: item.resolvedAt } : {}),
        },
        select: { id: true },
      });
      summary.complaints.created += 1;

      if (item.task) {
        const worker = workerMap.get(item.task.workerKey);
        await tx.task.create({
          data: {
            complaintId: createdComplaint.id,
            assignedById: manager.id,
            assignedToId: worker.id,
            organizationId: organization.id,
            status: item.task.status,
            dueDate: item.task.dueDate,
            notes: item.task.notes,
            ...(item.task.completedAt
              ? { completedAt: item.task.completedAt }
              : {}),
          },
        });
        summary.tasks.created += 1;
      }
    }
  });

  return summary;
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCliEntry) {
  try {
    const result = await seedDemoData();
    console.log('[Seed Demo] Completed safely:', JSON.stringify(result, null, 2));
  } catch (err) {
    console.error('[Seed Demo] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
