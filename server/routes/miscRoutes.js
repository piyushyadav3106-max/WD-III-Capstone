import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { getPublicSettings, updateSettings } from '../controllers/settingsController.js';
import {
  deleteNotification, listNotifications, markAllRead, markRead,
} from '../controllers/notificationController.js';
import { listActivity } from '../controllers/activityController.js';
import { highlights } from '../controllers/catalogController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { objectIdParam } from '../validators/helpers.js';
import { updateSettingsValidator } from '../validators/settingsValidator.js';

export const dashboardRoutes = Router();
dashboardRoutes.use(protect);
dashboardRoutes.get('/', getDashboard);

export const settingsRoutes = Router();
settingsRoutes.use(protect);
settingsRoutes.get('/', getPublicSettings);
settingsRoutes.put('/', authorize('admin'), updateSettingsValidator, validate, updateSettings);

export const notificationRoutes = Router();
notificationRoutes.use(protect);
notificationRoutes.get('/', listNotifications);
notificationRoutes.patch('/read-all', markAllRead);
notificationRoutes.patch('/:id/read', objectIdParam(), validate, markRead);
notificationRoutes.delete('/:id', objectIdParam(), validate, deleteNotification);

export const activityRoutes = Router();
activityRoutes.use(protect, authorize('librarian', 'admin'));
activityRoutes.get('/', listActivity);

export const catalogRoutes = Router();
catalogRoutes.get('/highlights', highlights);
