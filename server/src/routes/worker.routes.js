import { Router } from 'express';
import {
  getWorkerDashboard,
  getWorkerTaskById,
  listWorkerTasks,
  updateWorkerTaskStatus,
} from '../controllers/worker.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { apiRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { updateTaskStatusSchema } from '../validators/worker.validator.js';

const router = Router();

router.use(requireAuth, apiRateLimiter, requireRole('WORKER'));

router.get('/dashboard', getWorkerDashboard);
router.get('/tasks', listWorkerTasks);
router.get('/tasks/:id', getWorkerTaskById);
router.patch(
  '/tasks/:id/status',
  validateBody(updateTaskStatusSchema),
  updateWorkerTaskStatus
);

export default router;
