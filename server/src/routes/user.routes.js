import { Router } from 'express';
import {
  createWorker,
  listManagerTenants,
  listWorkers,
} from '../controllers/user.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  apiRateLimiter,
  sensitiveActionRateLimiter,
} from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { createWorkerSchema } from '../validators/auth.validator.js';

const router = Router();

router.use(requireAuth, apiRateLimiter, requireRole('PROPERTY_MANAGER'));

router.get('/workers', listWorkers);
router.post(
  '/workers',
  sensitiveActionRateLimiter,
  validateBody(createWorkerSchema),
  createWorker
);
router.get('/tenants', listManagerTenants);

export default router;
