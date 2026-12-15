import crypto from 'node:crypto';
import { prisma } from '../config/prisma.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../utils/pagination.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';
import { uuidParamSchema } from '../validators/complaint.validator.js';

function validateUuid(id, res) {
  const parsed = uuidParamSchema.safeParse(id);
  if (!parsed.success) {
    res.status(400).json({
      status: 'error',
      message: 'Invalid complaint ID format',
    });
    return false;
  }
  return true;
}

const MAX_COMPLAINT_NUMBER_ATTEMPTS = 5;

function generateComplaintNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `PC-${year}-${suffix}`;
}

/**
 * Internal handler accepting an injectable Prisma client for deterministic collision testing.
 */
export async function createComplaintWithDb(req, res, next, db = prisma) {
  try {
    const { propertyId, title, description, category, priority, imageUrl } =
      req.body;
    const userId = req.user.id;

    let result = null;
    for (let attempt = 1; attempt <= MAX_COMPLAINT_NUMBER_ATTEMPTS; attempt += 1) {
      const complaintNumber = generateComplaintNumber();
      try {
        result = await db.$transaction(async (tx) => {
          const membership = await tx.propertyMember.findUnique({
            where: {
              userId_propertyId: {
                userId,
                propertyId,
              },
            },
            select: {
              id: true,
              property: {
                select: { organizationId: true },
              },
            },
          });

          if (!membership) {
            return {
              status: 403,
              message:
                'You can only submit complaints for properties where you are a member',
            };
          }

          if (!membership.property?.organizationId) {
            return {
              status: 400,
              message: 'Property is not assigned to an organization',
            };
          }

          const complaint = await tx.complaint.create({
            data: {
              complaintNumber,
              title,
              description,
              category,
              priority,
              status: 'PENDING',
              imageUrl: imageUrl || null,
              propertyId,
              createdById: userId,
              organizationId: membership.property.organizationId,
            },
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
                },
              },
              feedback: true,
            },
          });

          return { status: 201, complaint };
        });
        break;
      } catch (err) {
        if (err?.code === 'P2002') {
          if (attempt === MAX_COMPLAINT_NUMBER_ATTEMPTS) {
            return res.status(409).json({
              status: 'error',
              message:
                'Unable to generate a unique complaint number; please try again',
            });
          }
          continue;
        }
        throw err;
      }
    }

    if (result.status !== 201) {
      return res.status(result.status).json({
        status: 'error',
        message: result.message,
      });
    }

    return res.status(201).json({
      status: 'ok',
      complaint: result.complaint,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/complaints
 * Creates a complaint for a property where the authenticated tenant is a member.
 */
export function createComplaint(req, res, next) {
  return createComplaintWithDb(req, res, next, prisma);
}

/**
 * GET /api/v1/complaints
 * Lists all complaints submitted by the authenticated tenant.
 */
export async function listTenantComplaints(req, res, next) {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({
        status: 'error',
        message: parsed.error,
      });
    }

    const userId = req.user.id;
    const { status, propertyId } = req.query;

    const where = {
      createdById: userId,
      ...(status &&
      ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'].includes(
        String(status)
      )
        ? { status: String(status) }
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
          task: {
            select: {
              id: true,
              status: true,
              dueDate: true,
              notes: true,
              completedAt: true,
              assignedTo: { select: SAFE_USER_SELECT },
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
 * GET /api/v1/complaints/:id
 * Returns complaint details if owned by the authenticated tenant.
 */
export async function getComplaintById(req, res, next) {
  try {
    const { id } = req.params;
    if (!validateUuid(id, res)) return;

    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            address: true,
            manager: {
              select: { id: true, name: true, email: true, phone: true },
            },
          },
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
    });

    if (!complaint) {
      return res.status(404).json({
        status: 'error',
        message: 'Complaint not found',
      });
    }

    if (complaint.createdById !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to view this complaint',
      });
    }

    return res.status(200).json({
      status: 'ok',
      complaint,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/complaints/:id/feedback
 * Submits rating (1-5) and optional comment for a RESOLVED complaint owned by the tenant.
 */
export async function submitComplaintFeedback(req, res, next) {
  try {
    const { id } = req.params;
    if (!validateUuid(id, res)) return;

    const { rating, comment } = req.body;
    const userId = req.user.id;

    const result = await prisma.$transaction(async (tx) => {
      const complaint = await tx.complaint.findUnique({
        where: { id },
        select: { id: true, createdById: true, status: true },
      });

      if (!complaint) {
        return { status: 404, message: 'Complaint not found' };
      }

      if (complaint.createdById !== userId) {
        return {
          status: 403,
          message: 'You can only submit feedback for your own complaints',
        };
      }

      if (complaint.status !== 'RESOLVED') {
        return {
          status: 400,
          message: 'Feedback can only be submitted after a complaint is resolved',
        };
      }

      const existingFeedback = await tx.feedback.findUnique({
        where: { complaintId: complaint.id },
        select: { id: true },
      });

      if (existingFeedback) {
        return {
          status: 409,
          message: 'Feedback has already been submitted for this complaint',
        };
      }

      const feedback = await tx.feedback.create({
        data: {
          complaintId: complaint.id,
          userId,
          rating,
          comment: comment || null,
        },
      });

      return { status: 201, feedback };
    });

    if (result.status !== 201) {
      return res.status(result.status).json({
        status: 'error',
        message: result.message,
      });
    }

    return res.status(201).json({
      status: 'ok',
      feedback: result.feedback,
    });
  } catch (err) {
    return next(err);
  }
}
