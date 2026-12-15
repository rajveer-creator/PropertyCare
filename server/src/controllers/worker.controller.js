import { prisma } from '../config/prisma.js';
import { logger } from '../utils/logger.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../utils/pagination.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';
import { uuidParamSchema } from '../validators/worker.validator.js';

const WORKER_TASK_INCLUDE = {
  complaint: {
    select: {
      id: true,
      complaintNumber: true,
      title: true,
      description: true,
      category: true,
      priority: true,
      status: true,
      imageUrl: true,
      createdAt: true,
      resolvedAt: true,
      property: {
        select: {
          id: true,
          name: true,
          address: true,
        },
      },
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  },
  assignedBy: {
    select: SAFE_USER_SELECT,
  },
  assignedTo: {
    select: SAFE_USER_SELECT,
  },
};

/**
 * GET /api/v1/worker/dashboard
 * Returns summary counts and active/completed tasks assigned to the authenticated worker.
 */
export async function getWorkerDashboard(req, res, next) {
  try {
    const workerId = req.user.id;
    const organizationId = req.user.organizationId;
    const baseWhere = {
      assignedToId: workerId,
      organizationId,
    };

    const [statusGroups, activeTasks, recentCompletedTasks] = await Promise.all([
      prisma.task.groupBy({
        by: ['status'],
        where: baseWhere,
        _count: { _all: true },
      }),
      prisma.task.findMany({
        where: {
          ...baseWhere,
          status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
        },
        take: 20,
        orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
        include: WORKER_TASK_INCLUDE,
      }),
      prisma.task.findMany({
        where: {
          ...baseWhere,
          status: 'COMPLETED',
        },
        take: 5,
        orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
        include: WORKER_TASK_INCLUDE,
      }),
    ]);

    let assignedCount = 0;
    let inProgressCount = 0;
    let completedCount = 0;

    for (const group of statusGroups) {
      const count = group._count._all;
      if (group.status === 'ASSIGNED') assignedCount = count;
      else if (group.status === 'IN_PROGRESS') inProgressCount = count;
      else if (group.status === 'COMPLETED') completedCount = count;
    }

    return res.status(200).json({
      status: 'ok',
      summary: {
        totalTasks: assignedCount + inProgressCount + completedCount,
        assignedCount,
        inProgressCount,
        completedCount,
      },
      activeTasks,
      recentCompletedTasks,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/worker/tasks
 * Lists tasks assigned only to the authenticated worker (paginated).
 */
export async function listWorkerTasks(req, res, next) {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({
        status: 'error',
        message: parsed.error,
      });
    }

    const workerId = req.user.id;
    const organizationId = req.user.organizationId;
    const { status } = req.query;

    const where = {
      assignedToId: workerId,
      organizationId,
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
        orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
        include: WORKER_TASK_INCLUDE,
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

/**
 * GET /api/v1/worker/tasks/:id
 * Returns full details for a task owned by the authenticated worker.
 */
export async function getWorkerTaskById(req, res, next) {
  try {
    const { id } = req.params;
    if (!uuidParamSchema.safeParse(id).success) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid task ID format',
      });
    }

    const task = await prisma.task.findUnique({
      where: { id },
      include: WORKER_TASK_INCLUDE,
    });

    if (!task) {
      return res.status(404).json({
        status: 'error',
        message: 'Task not found',
      });
    }

    if (
      task.assignedToId !== req.user.id ||
      task.organizationId !== req.user.organizationId
    ) {
      logger.warn('cross_org_access_denied', {
        requestId: req.requestId,
        userId: req.user.id,
        organizationId: req.user.organizationId,
        resourceType: 'task',
        resourceId: id,
        action: 'read',
      });
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to view this task',
      });
    }

    return res.status(200).json({
      status: 'ok',
      task,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/worker/tasks/:id/status
 * Transitions a worker-owned task and synchronizes its complaint status transactionally.
 */
export async function updateWorkerTaskStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!uuidParamSchema.safeParse(id).success) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid task ID format',
      });
    }

    const { status: nextStatus, notes } = req.body;
    const workerId = req.user.id;
    const organizationId = req.user.organizationId;

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.task.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          assignedToId: true,
          organizationId: true,
          complaintId: true,
          notes: true,
        },
      });

      if (!existing) {
        return { status: 404, message: 'Task not found' };
      }

      if (
        existing.assignedToId !== workerId ||
        existing.organizationId !== organizationId
      ) {
        logger.warn('cross_org_access_denied', {
          requestId: req.requestId,
          userId: workerId,
          organizationId,
          resourceType: 'task',
          resourceId: id,
          action: 'update_status',
        });
        return {
          status: 403,
          message: 'You do not have permission to update this task',
        };
      }

      if (existing.status === 'COMPLETED') {
        return {
          status: 400,
          message: 'Completed tasks cannot be modified',
        };
      }

      // Enforce valid transitions: ASSIGNED -> IN_PROGRESS, IN_PROGRESS -> COMPLETED
      if (nextStatus === 'IN_PROGRESS' && existing.status !== 'ASSIGNED') {
        return {
          status: 400,
          message: 'Only ASSIGNED tasks can be started',
        };
      }

      if (nextStatus === 'COMPLETED' && existing.status !== 'IN_PROGRESS') {
        return {
          status: 400,
          message: 'Task must be IN_PROGRESS before marking as COMPLETED',
        };
      }

      const now = new Date();
      const isCompleting = nextStatus === 'COMPLETED';
      const expectedCurrentStatus =
        nextStatus === 'IN_PROGRESS' ? 'ASSIGNED' : 'IN_PROGRESS';

      const updated = await tx.task.updateMany({
        where: {
          id: existing.id,
          assignedToId: workerId,
          organizationId,
          status: expectedCurrentStatus,
        },
        data: {
          status: nextStatus,
          ...(notes !== undefined ? { notes } : {}),
          ...(isCompleting ? { completedAt: now } : {}),
        },
      });

      if (updated.count === 0) {
        return {
          status: 409,
          message:
            'Task status was updated concurrently; please refresh and try again',
        };
      }

      const complaintUpdated = await tx.complaint.updateMany({
        where: {
          id: existing.complaintId,
          organizationId,
        },
        data: {
          status: isCompleting ? 'RESOLVED' : 'IN_PROGRESS',
          ...(isCompleting ? { resolvedAt: now } : {}),
        },
      });

      if (complaintUpdated.count === 0) {
        const conflictErr = new Error('Complaint record missing or out of sync');
        conflictErr.statusCode = 409;
        throw conflictErr;
      }

      const updatedTask = await tx.task.findUnique({
        where: { id: existing.id },
        include: WORKER_TASK_INCLUDE,
      });

      return { status: 200, task: updatedTask };
    });

    if (result.status !== 200) {
      return res.status(result.status).json({
        status: 'error',
        message: result.message,
      });
    }

    return res.status(200).json({
      status: 'ok',
      task: result.task,
    });
  } catch (err) {
    if (err?.code === 'P2034') {
      return res.status(409).json({
        status: 'error',
        message: 'Concurrent status update conflict; please retry',
      });
    }
    return next(err);
  }
}
