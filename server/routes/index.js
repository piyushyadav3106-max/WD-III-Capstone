import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import bookRoutes from './bookRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import loanRoutes from './loanRoutes.js';
import {
  activityRoutes, catalogRoutes, dashboardRoutes, notificationRoutes, settingsRoutes,
} from './miscRoutes.js';

const router = Router();

router.get('/health', (_req, res) => res.status(200).json({ success: true, message: 'API is running', data: { uptime: process.uptime() } }));
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/books', bookRoutes);
router.use('/categories', categoryRoutes);
router.use('/loans', loanRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/settings', settingsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/activity', activityRoutes);
router.use('/catalog', catalogRoutes);

export default router;
