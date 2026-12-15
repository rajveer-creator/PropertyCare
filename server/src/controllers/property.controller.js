import { prisma } from '../config/prisma.js';
import { logger } from '../utils/logger.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../utils/pagination.js';
import { SAFE_USER_SELECT } from '../utils/userSelect.js';
import { uuidParamSchema } from '../validators/property.validator.js';

function validateUuid(id, res) {
  const parsed = uuidParamSchema.safeParse(id);
  if (!parsed.success) {
    res.status(400).json({
      status: 'error',
      message: 'Invalid property or user ID',
    });
    return false;
  }
  return true;
}

/**
 * GET /api/v1/properties
 * Lists all properties owned by the authenticated PROPERTY_MANAGER.
 */
export async function listManagerProperties(req, res, next) {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({
        status: 'error',
        message: parsed.error,
      });
    }

    const where = {
      organizationId: req.user.organizationId,
      managerId: req.user.id,
    };

    const [total, properties] = await prisma.$transaction([
      prisma.property.count({ where }),
      prisma.property.findMany({
        where,
        skip: parsed.skip,
        take: parsed.take,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          _count: {
            select: {
              members: true,
              complaints: true,
            },
          },
          members: {
            orderBy: { createdAt: 'desc' },
            include: {
              user: {
                select: SAFE_USER_SELECT,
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

/**
 * POST /api/v1/properties
 * Creates a new property owned by the authenticated PROPERTY_MANAGER.
 */
export async function createProperty(req, res, next) {
  try {
    const { name, address, description } = req.body;

    const property = await prisma.property.create({
      data: {
        name,
        address,
        description: description || null,
        managerId: req.user.id,
        organizationId: req.user.organizationId,
      },
      include: {
        _count: {
          select: {
            members: true,
            complaints: true,
          },
        },
        members: {
          include: {
            user: {
              select: SAFE_USER_SELECT,
            },
          },
        },
      },
    });

    return res.status(201).json({
      status: 'ok',
      property,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/properties/:id
 * Returns property details if owned by the authenticated PROPERTY_MANAGER.
 */
export async function getPropertyById(req, res, next) {
  try {
    const { id } = req.params;
    if (!validateUuid(id, res)) return;

    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            members: true,
            complaints: true,
          },
        },
        members: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: SAFE_USER_SELECT,
            },
          },
        },
        complaints: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            createdBy: {
              select: SAFE_USER_SELECT,
            },
          },
        },
      },
    });

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found',
      });
    }

    if (
      property.organizationId !== req.user.organizationId ||
      property.managerId !== req.user.id
    ) {
      logger.warn('cross_org_access_denied', {
        requestId: req.requestId,
        userId: req.user.id,
        organizationId: req.user.organizationId,
        resourceType: 'property',
        resourceId: id,
        action: 'read',
      });
      return res.status(403).json({
        status: 'error',
        message: 'You do not have access to this property',
      });
    }

    return res.status(200).json({
      status: 'ok',
      property,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/properties/:id
 * Updates a property owned by the authenticated PROPERTY_MANAGER.
 */
export async function updateProperty(req, res, next) {
  try {
    const { id } = req.params;
    if (!validateUuid(id, res)) return;

    const existing = await prisma.property.findUnique({
      where: { id },
      select: { id: true, managerId: true, organizationId: true },
    });

    if (!existing) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found',
      });
    }

    if (
      existing.organizationId !== req.user.organizationId ||
      existing.managerId !== req.user.id
    ) {
      logger.warn('cross_org_access_denied', {
        requestId: req.requestId,
        userId: req.user.id,
        organizationId: req.user.organizationId,
        resourceType: 'property',
        resourceId: id,
        action: 'update',
      });
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to edit this property',
      });
    }

    const { name, address, description } = req.body;
    const property = await prisma.property.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(address !== undefined ? { address } : {}),
        ...(description !== undefined
          ? { description: description === '' ? null : description }
          : {}),
      },
      include: {
        _count: {
          select: {
            members: true,
            complaints: true,
          },
        },
        members: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: SAFE_USER_SELECT,
            },
          },
        },
      },
    });

    return res.status(200).json({
      status: 'ok',
      property,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/properties/:id/members
 * Adds a registered TENANT to a manager-owned property inside a transaction.
 */
export async function addTenantToProperty(req, res, next) {
  try {
    const { id } = req.params;
    if (!validateUuid(id, res)) return;

    const { email } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const property = await tx.property.findUnique({
        where: { id },
        select: { id: true, name: true, managerId: true, organizationId: true },
      });

      if (!property) {
        return { status: 404, message: 'Property not found' };
      }

      if (
        property.organizationId !== req.user.organizationId ||
        property.managerId !== req.user.id
      ) {
        logger.warn('cross_org_access_denied', {
          requestId: req.requestId,
          userId: req.user.id,
          organizationId: req.user.organizationId,
          resourceType: 'property',
          resourceId: id,
          action: 'add_member',
        });
        return {
          status: 403,
          message: 'You do not have permission to manage this property',
        };
      }

      const tenant = await tx.user.findUnique({
        where: { email },
        select: SAFE_USER_SELECT,
      });

      if (!tenant) {
        return {
          status: 404,
          message: 'No registered user found with that email address',
        };
      }

      if (tenant.role !== 'TENANT') {
        return {
          status: 400,
          message: 'Only registered TENANT accounts can be added to a property',
        };
      }

      const existingMember = await tx.propertyMember.findUnique({
        where: {
          userId_propertyId: {
            userId: tenant.id,
            propertyId: property.id,
          },
        },
      });

      if (existingMember) {
        return {
          status: 409,
          message: 'This tenant is already assigned to this property',
        };
      }

      const membership = await tx.propertyMember.create({
        data: {
          userId: tenant.id,
          propertyId: property.id,
        },
        include: {
          user: {
            select: SAFE_USER_SELECT,
          },
          property: {
            select: { id: true, name: true, address: true },
          },
        },
      });

      return { status: 201, membership };
    });

    if (result.status !== 201) {
      return res.status(result.status).json({
        status: 'error',
        message: result.message,
      });
    }

    return res.status(201).json({
      status: 'ok',
      membership: result.membership,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/v1/properties/:id/members/:userId
 * Removes a tenant membership from a manager-owned property.
 */
export async function removeTenantFromProperty(req, res, next) {
  try {
    const { id, userId } = req.params;
    if (!validateUuid(id, res) || !validateUuid(userId, res)) return;

    const property = await prisma.property.findUnique({
      where: { id },
      select: { id: true, managerId: true, organizationId: true },
    });

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found',
      });
    }

    if (
      property.organizationId !== req.user.organizationId ||
      property.managerId !== req.user.id
    ) {
      logger.warn('cross_org_access_denied', {
        requestId: req.requestId,
        userId: req.user.id,
        organizationId: req.user.organizationId,
        resourceType: 'property',
        resourceId: id,
        action: 'remove_member',
      });
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to manage this property',
      });
    }

    const existing = await prisma.propertyMember.findUnique({
      where: {
        userId_propertyId: {
          userId,
          propertyId: id,
        },
      },
    });

    if (!existing) {
      return res.status(404).json({
        status: 'error',
        message: 'Tenant membership not found for this property',
      });
    }

    await prisma.propertyMember.delete({
      where: {
        userId_propertyId: {
          userId,
          propertyId: id,
        },
      },
    });

    return res.status(200).json({
      status: 'ok',
      message: 'Tenant removed from property',
    });
  } catch (err) {
    return next(err);
  }
}
