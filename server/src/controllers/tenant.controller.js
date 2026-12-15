import { prisma } from '../config/prisma.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../utils/pagination.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';

/**
 * GET /api/v1/tenant/dashboard
 * Returns aggregated PostgreSQL summary metrics, bounded assigned properties, and recent complaints for the tenant.
 */
export async function getTenantDashboard(req, res, next) {
  try {
    const userId = req.user.id;
    const propertyWhere = {
      members: {
        some: { userId },
      },
    };
    const complaintWhere = { createdById: userId };

    const [
      propertiesCount,
      properties,
      statusGroups,
      feedbackCount,
      recentComplaints,
    ] = await Promise.all([
      prisma.property.count({ where: propertyWhere }),
      prisma.property.findMany({
        where: propertyWhere,
        take: 20,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          manager: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          _count: {
            select: {
              complaints: {
                where: { createdById: userId },
              },
            },
          },
        },
      }),
      prisma.complaint.groupBy({
        by: ['status'],
        where: complaintWhere,
        _count: { _all: true },
      }),
      prisma.feedback.count({ where: { userId } }),
      prisma.complaint.findMany({
        where: complaintWhere,
        take: 5,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          property: {
            select: { id: true, name: true, address: true },
          },
          task: {
            select: {
              id: true,
              status: true,
              dueDate: true,
              completedAt: true,
              assignedTo: { select: SAFE_USER_SELECT },
            },
          },
          feedback: true,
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

    let totalComplaints = 0;
    for (const group of statusGroups) {
      const count = group._count._all;
      totalComplaints += count;
      if (statusCounts[group.status] !== undefined) {
        statusCounts[group.status] = count;
      }
    }

    return res.status(200).json({
      status: 'ok',
      summary: {
        propertiesCount,
        totalComplaints,
        pendingCount: statusCounts.PENDING,
        activeCount: statusCounts.ASSIGNED + statusCounts.IN_PROGRESS,
        resolvedCount: statusCounts.RESOLVED,
        feedbackCount,
      },
      properties,
      recentComplaints,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/tenant/properties
 * Lists properties where the authenticated tenant is a registered member (paginated).
 */
export async function getTenantProperties(req, res, next) {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({
        status: 'error',
        message: parsed.error,
      });
    }

    const userId = req.user.id;
    const where = {
      members: {
        some: { userId },
      },
    };

    const [total, properties] = await prisma.$transaction([
      prisma.property.count({ where }),
      prisma.property.findMany({
        where,
        skip: parsed.skip,
        take: parsed.take,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          manager: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          _count: {
            select: {
              complaints: {
                where: { createdById: userId },
              },
            },
          },
        },
      }),
    ]);

    return res.status(200).json({
      status: 'ok',
      properties,
      data: properties,
      pagination: buildPaginationMeta({
        page: parsed.page,
        limit: parsed.limit,
        total,
      }),
    });
  } catch (err) {
    return next(err);
  }
}
