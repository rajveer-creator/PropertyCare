import { prisma } from '../config/prisma.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';

const DASHBOARD_RECENT_LIMIT = 20;

/**
 * GET /api/v1/dashboard/manager
 * Returns aggregated PostgreSQL portfolio metrics, breakdowns, and bounded recent complaints/tasks for the manager.
 */
export async function getManagerDashboard(req, res, next) {
  try {
    const managerId = req.user.id;
    const organizationId = req.user.organizationId;

    const complaintWhere = {
      organizationId,
      property: { organizationId, managerId },
    };

    const taskWhere = {
      organizationId,
      complaint: {
        organizationId,
        property: { organizationId, managerId },
      },
    };

    const [
      propertiesCount,
      tenantsCount,
      workersCount,
      statusGroups,
      priorityGroups,
      categoryGroups,
      tasksCount,
      complaints,
      tasks,
    ] = await Promise.all([
      prisma.property.count({ where: { organizationId, managerId } }),
      prisma.propertyMember.count({
        where: { property: { organizationId, managerId } },
      }),
      prisma.user.count({ where: { role: 'WORKER', organizationId } }),
      prisma.complaint.groupBy({
        by: ['status'],
        where: complaintWhere,
        _count: { _all: true },
      }),
      prisma.complaint.groupBy({
        by: ['priority'],
        where: complaintWhere,
        _count: { _all: true },
      }),
      prisma.complaint.groupBy({
        by: ['category'],
        where: complaintWhere,
        _count: { _all: true },
      }),
      prisma.task.count({ where: taskWhere }),
      prisma.complaint.findMany({
        where: complaintWhere,
        take: DASHBOARD_RECENT_LIMIT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          property: { select: { id: true, name: true } },
          createdBy: { select: SAFE_USER_SELECT },
          task: {
            include: {
              assignedTo: { select: SAFE_USER_SELECT },
            },
          },
        },
      }),
      prisma.task.findMany({
        where: taskWhere,
        take: DASHBOARD_RECENT_LIMIT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          complaint: {
            select: {
              id: true,
              complaintNumber: true,
              title: true,
              priority: true,
              property: { select: { id: true, name: true } },
            },
          },
          assignedTo: { select: SAFE_USER_SELECT },
          assignedBy: { select: SAFE_USER_SELECT },
        },
      }),
    ]);

    const statusCounts = {
      PENDING: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      CANCELLED: 0,
    };

    let complaintsCount = 0;
    for (const group of statusGroups) {
      const count = group._count._all;
      complaintsCount += count;
      if (statusCounts[group.status] !== undefined) {
        statusCounts[group.status] = count;
      }
    }

    const priorityCounts = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      URGENT: 0,
    };
    for (const group of priorityGroups) {
      if (priorityCounts[group.priority] !== undefined) {
        priorityCounts[group.priority] = group._count._all;
      }
    }

    const openComplaintsCount =
      statusCounts.PENDING + statusCounts.ASSIGNED + statusCounts.IN_PROGRESS;

    const complaintsByCategory = categoryGroups.map((group) => ({
      category: group.category,
      count: group._count._all,
    }));

    return res.status(200).json({
      status: 'ok',
      summary: {
        propertiesCount,
        tenantsCount,
        workersCount,
        complaintsCount,
        openComplaintsCount,
        resolvedComplaintsCount: statusCounts.RESOLVED,
        tasksCount,
      },
      analytics: {
        byStatus: statusCounts,
        byPriority: priorityCounts,
        byCategory: complaintsByCategory,
      },
      complaints,
      tasks,
    });
  } catch (err) {
    return next(err);
  }
}
