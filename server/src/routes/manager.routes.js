import { Router } from 'express';
import {
  assignComplaintToWorker,
  listManagerComplaints,
  listManagerTasks,
} from '../controllers/manager.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  apiRateLimiter,
  sensitiveActionRateLimiter,
} from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { assignComplaintSchema } from '../validators/manager.validator.js';

const router = Router();

router.use(requireAuth, apiRateLimiter, requireRole('PROPERTY_MANAGER'));

router.get('/complaints', listManagerComplaints);
router.post(
  '/complaints/:id/assign',
  sensitiveActionRateLimiter,
  validateBody(assignComplaintSchema),
  assignComplaintToWorker
);
router.get('/tasks', listManagerTasks);

export default router;
