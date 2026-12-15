import { Router } from 'express';
import authRoutes from './auth.routes.js';
import complaintRoutes from './complaint.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import healthRoutes from './health.routes.js';
import managerRoutes from './manager.routes.js';
import propertyRoutes from './property.routes.js';
import tenantRoutes from './tenant.routes.js';
import userRoutes from './user.routes.js';
import workerRoutes from './worker.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/properties', propertyRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/tenant', tenantRoutes);
router.use('/complaints', complaintRoutes);
router.use('/manager', managerRoutes);
router.use('/worker', workerRoutes);

export default router;
