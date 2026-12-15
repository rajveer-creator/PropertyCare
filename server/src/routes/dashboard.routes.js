import { Router } from 'express';
import { getManagerDashboard } from '../controllers/dashboard.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { apiRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get(
  '/manager',
  requireAuth,
  apiRateLimiter,
  requireRole('PROPERTY_MANAGER'),
  getManagerDashboard
);

export default router;
