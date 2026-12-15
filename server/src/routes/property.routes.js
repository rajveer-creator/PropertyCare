import { Router } from 'express';
import {
  addTenantToProperty,
  createProperty,
  getPropertyById,
  listManagerProperties,
  removeTenantFromProperty,
  updateProperty,
} from '../controllers/property.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  apiRateLimiter,
  sensitiveActionRateLimiter,
} from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  addPropertyMemberSchema,
  createPropertySchema,
  updatePropertySchema,
} from '../validators/property.validator.js';

const router = Router();

router.use(requireAuth, apiRateLimiter, requireRole('PROPERTY_MANAGER'));

router.get('/', listManagerProperties);
router.post(
  '/',
  sensitiveActionRateLimiter,
  validateBody(createPropertySchema),
  createProperty
);
router.get('/:id', getPropertyById);
router.patch('/:id', validateBody(updatePropertySchema), updateProperty);
router.post(
  '/:id/members',
  validateBody(addPropertyMemberSchema),
  addTenantToProperty
);
router.delete('/:id/members/:userId', removeTenantFromProperty);

export default router;
