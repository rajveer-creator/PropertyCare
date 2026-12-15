import { Router } from 'express';
import {
  createComplaint,
  getComplaintById,
  listTenantComplaints,
  submitComplaintFeedback,
} from '../controllers/complaint.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  apiRateLimiter,
  sensitiveActionRateLimiter,
} from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  createComplaintSchema,
  createFeedbackSchema,
} from '../validators/complaint.validator.js';

const router = Router();

router.use(requireAuth, apiRateLimiter, requireRole('TENANT'));

router.get('/', listTenantComplaints);
router.post(
  '/',
  sensitiveActionRateLimiter,
  validateBody(createComplaintSchema),
  createComplaint
);
router.get('/:id', getComplaintById);
router.post(
  '/:id/feedback',
  validateBody(createFeedbackSchema),
  submitComplaintFeedback
);

export default router;
