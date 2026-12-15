import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { logger } from '../utils/logger.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../utils/pagination.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';

const BCRYPT_SALT_ROUNDS = 12;

/**
 * POST /api/v1/users/workers
 * Protected manager-only endpoint to create WORKER accounts.
 */
export async function createWorker(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;
    const organizationId = req.user?.organizationId;

    if (!organizationId) {
      return res.status(403).json({
        status: 'error',
        message: 'Manager account is not assigned to an organization',
      });
    }

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({
        status: 'error',
        message: 'An account with this email already exists',
      });
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const worker = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        phone: phone || null,
        role: 'WORKER',
        organizationId,
      },
      select: SAFE_USER_SELECT,
    });

    logger.info('worker_created', {
      requestId: req.requestId,
      workerId: worker.id,
      createdById: req.user.id,
      organizationId,
    });

    return res.status(201).json({
      status: 'ok',
      user: worker,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/users/workers
 * Lists all WORKER accounts with assigned task counts (no passwords).
 */
export async function listWorkers(req, res, next) {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({
        status: 'error',
        message: parsed.error,
      });
    }

    const organizationId = req.user.organizationId;
    const where = {
      role: 'WORKER',
      organizationId,
    };

    const [total, workers] = await prisma.$transaction([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip: parsed.skip,
        take: parsed.take,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          ...SAFE_USER_SELECT,
          _count: {
            select: {
              tasksAssignedTo: {
                where: { organizationId },
              },
            },
          },
          tasksAssignedTo: {
            where: { organizationId },
            orderBy: { createdAt: 'desc' },
            take: 5,
            select: {
              id: true,
              status: true,
              dueDate: true,
              complaint: {
                select: {
                  id: true,
                  complaintNumber: true,
                  title: true,
                  priority: true,
                },
              },
            },
          },
        },
      }),
    ]);

    return res.status(200).json({
      status: 'ok',
      workers,
      data: workers,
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
 * GET /api/v1/users/tenants
 * Lists all tenant memberships across properties owned by the authenticated manager.
 */
export async function listManagerTenants(req, res, next) {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({
        status: 'error',
        message: parsed.error,
      });
    }

    const where = {
      property: {
        organizationId: req.user.organizationId,
        managerId: req.user.id,
      },
    };

    const [total, memberships] = await prisma.$transaction([
      prisma.propertyMember.count({ where }),
      prisma.propertyMember.findMany({
        where,
        skip: parsed.skip,
        take: parsed.take,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          user: {
            select: SAFE_USER_SELECT,
          },
          property: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
      }),
    ]);

    return res.status(200).json({
      status: 'ok',
      memberships,
      data: memberships,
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
