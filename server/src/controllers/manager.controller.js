import { prisma } from '../config/prisma.js';
import { logger } from '../utils/logger.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../utils/pagination.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';
import { uuidParamSchema } from '../validators/manager.validator.js';

/**
 * GET /api/v1/manager/complaints
 * Lists complaints from properties owned by the authenticated manager, with filters.
 */
export async function listManagerComplaints(req, res, next) {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({
        status: 'error',
        message: parsed.error,
      });
    }

    const managerId = req.user.id;
    const organizationId = req.user.organizationId;
    const { status, priority, propertyId } = req.query;

    const where = {
      organizationId,
      property: { organizationId, managerId },
      ...(status &&
      ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'].includes(
        String(status)
      )
        ? { status: String(status) }
        : {}),
      ...(priority &&
      ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(String(priority))
        ? { priority: String(priority) }
        : {}),
      ...(propertyId && uuidParamSchema.safeParse(String(propertyId)).success
        ? { propertyId: String(propertyId) }
        : {}),
    };

    const [total, complaints] = await prisma.$transaction([
      prisma.complaint.count({ where }),
      prisma.complaint.findMany({
        where,
        skip: parsed.skip,
        take: parsed.take,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          property: {
            select: { id: true, name: true, address: true },
          },
          createdBy: {
            select: SAFE_USER_SELECT,
          },
          task: {
            include: {
              assignedTo: { select: SAFE_USER_SELECT },
              assignedBy: { select: SAFE_USER_SELECT },
            },
          },
          feedback: true,
        },
      }),
    ]);

    return res.status(200).json({
      status: 'ok',
      complaints,
      data: complaints,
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

/**
 * POST /api/v1/manager/complaints/:id/assign
 * Assigns (or explicitly reassigns) a complaint to a WORKER inside a transaction.
 */
export async function assignComplaintToWorker(req, res, next) {
  try {
    const { id } = req.params;
    if (!uuidParamSchema.safeParse(id).success) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid complaint ID format',
      });
    }

    const { workerId, dueDate, notes, reassign } = req.body;
    const managerId = req.user.id;
    const organizationId = req.user.organizationId;

    const result = await prisma.$transaction(async (tx) => {
      const complaint = await tx.complaint.findUnique({
        where: { id },
        include: {
          property: {
            select: { id: true, name: true, managerId: true, organizationId: true },
          },
          task: true,
        },
      });

      if (!complaint) {
        return { status: 404, message: 'Complaint not found' };
      }

      if (
        complaint.property.organizationId !== organizationId ||
        complaint.property.managerId !== managerId ||
        (complaint.organizationId && complaint.organizationId !== organizationId)
      ) {
        logger.warn('cross_org_access_denied', {
          requestId: req.requestId,
          userId: managerId,
          organizationId,
          resourceType: 'complaint',
          resourceId: id,
          action: 'assign',
        });
        return {
          status: 403,
          message: 'You do not own the property for this complaint',
        };
      }

      if (complaint.task && reassign && complaint.task.status !== 'ASSIGNED') {
        return {
          status: 409,
          message: 'Only ASSIGNED tasks can be reassigned',
        };
      }

      if (
        complaint.status === 'RESOLVED' ||
        complaint.status === 'CANCELLED'
      ) {
        return {
          status: 400,
          message: `Cannot assign a complaint that is already ${complaint.status}`,
        };
      }

      const worker = await tx.user.findUnique({
        where: { id: workerId },
        select: SAFE_USER_SELECT,
      });

      if (!worker) {
        return { status: 404, message: 'Maintenance worker not found' };
      }

      if (worker.role !== 'WORKER') {
        logger.warn('suspicious_assignment_attempt', {
          requestId: req.requestId,
          userId: managerId,
          organizationId,
          targetWorkerId: workerId,
          reason: 'invalid_worker_role',
        });
        return {
          status: 400,
          message: 'Selected user is not a maintenance worker',
        };
      }

      if (worker.organizationId !== organizationId) {
        logger.warn('suspicious_assignment_attempt', {
          requestId: req.requestId,
          userId: managerId,
          organizationId,
          targetWorkerId: workerId,
          reason: 'cross_organization_worker',
        });
        return {
          status: 403,
          message: 'Cannot assign a worker from another organization',
        };
      }

      // Prevent duplicate task creation unless explicit reassignment is requested
      if (complaint.task) {
        if (!reassign) {
          return {
            status: 409,
            message: 'A task is already assigned to this complaint',
          };
        }

        if (complaint.task.status !== 'ASSIGNED') {
          return {
            status: 409,
            message: 'Only ASSIGNED tasks can be reassigned',
          };
        }

        const updated = await tx.task.updateMany({
          where: {
            id: complaint.task.id,
            organizationId,
            status: 'ASSIGNED',
          },
          data: {
            assignedToId: worker.id,
            assignedById: managerId,
            organizationId,
            dueDate: dueDate ? new Date(dueDate) : null,
            notes: notes !== undefined ? notes : complaint.task.notes,
          },
        });

        if (updated.count === 0) {
          return {
            status: 409,
            message:
              'Task was started, completed, or modified concurrently and cannot be reassigned',
          };
        }

        const updatedTask = await tx.task.findUnique({
          where: { id: complaint.task.id },
          include: {
            complaint: {
              include: {
                property: { select: { id: true, name: true, address: true } },
                createdBy: { select: SAFE_USER_SELECT },
              },
            },
            assignedTo: { select: SAFE_USER_SELECT },
            assignedBy: { select: SAFE_USER_SELECT },
          },
        });

        return { status: 200, task: updatedTask };
      }

      if (complaint.status !== 'PENDING') {
        return {
          status: 400,
          message: 'Only PENDING complaints can receive a new task assignment',
        };
      }

      // Atomically claim the PENDING complaint row before creating the Task
      const claimed = await tx.complaint.updateMany({
        where: {
          id: complaint.id,
          status: 'PENDING',
          organizationId,
          property: { organizationId, managerId },
        },
        data: { status: 'ASSIGNED' },
      });

      if (claimed.count === 0) {
        return {
          status: 409,
          message:
            'Complaint was already assigned or modified concurrently',
        };
      }

      const createdTask = await tx.task.create({
        data: {
          complaintId: complaint.id,
          assignedById: managerId,
          assignedToId: worker.id,
          organizationId,
          dueDate: dueDate ? new Date(dueDate) : null,
          notes: notes || null,
          status: 'ASSIGNED',
        },
        include: {
          complaint: {
            include: {
              property: { select: { id: true, name: true, address: true } },
              createdBy: { select: SAFE_USER_SELECT },
            },
          },
          assignedTo: { select: SAFE_USER_SELECT },
          assignedBy: { select: SAFE_USER_SELECT },
        },
      });

      return { status: 201, task: createdTask };
    });

    if (result.status !== 200 && result.status !== 201) {
      return res.status(result.status).json({
        status: 'error',
        message: result.message,
      });
    }

    return res.status(result.status).json({
      status: 'ok',
      task: result.task,
    });
  } catch (err) {
    if (err?.code === 'P2002') {
      return res.status(409).json({
        status: 'error',
        message: 'A task is already assigned to this complaint',
      });
    }
    if (err?.code === 'P2034') {
      return res.status(409).json({
        status: 'error',
        message: 'Concurrent assignment conflict; please retry',
      });
    }
    return next(err);
  }
}

/**
 * GET /api/v1/manager/tasks
 * Lists all maintenance tasks across properties owned by the authenticated manager.
 */
export async function listManagerTasks(req, res, next) {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({
        status: 'error',
        message: parsed.error,
      });
    }

    const managerId = req.user.id;
    const organizationId = req.user.organizationId;
    const { status } = req.query;

    const where = {
      organizationId,
      complaint: {
        organizationId,
        property: { organizationId, managerId },
      },
      ...(status &&
      ['ASSIGNED', 'IN_PROGRESS', 'COMPLETED'].includes(String(status))
        ? { status: String(status) }
        : {}),
    };

    const [total, tasks] = await prisma.$transaction([
      prisma.task.count({ where }),
      prisma.task.findMany({
        where,
        skip: parsed.skip,
        take: parsed.take,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          complaint: {
            select: {
              id: true,
              complaintNumber: true,
              title: true,
              priority: true,
              status: true,
              property: { select: { id: true, name: true, address: true } },
              createdBy: { select: SAFE_USER_SELECT },
            },
          },
          assignedTo: { select: SAFE_USER_SELECT },
          assignedBy: { select: SAFE_USER_SELECT },
        },
      }),
    ]);

    return res.status(200).json({
      status: 'ok',
      tasks,
      data: tasks,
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
