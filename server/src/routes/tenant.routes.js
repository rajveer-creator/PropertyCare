import { Router } from 'express';
import {
  getTenantDashboard,
  getTenantProperties,
} from '../controllers/tenant.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { apiRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(requireAuth, apiRateLimiter, requireRole('TENANT'));

router.get('/dashboard', getTenantDashboard);
router.get('/properties', getTenantProperties);

export default router;
