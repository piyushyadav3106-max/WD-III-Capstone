import Notification from '../models/Notification.js';
import { logger } from '../utils/logger.js';

// Notifications are a side effect of a successful business operation. A failure
// here must never turn a completed borrow/return/registration into a 500.
export async function notify(userId, { title, message, type = 'system', link = '' }) {
  try {
    return await Notification.create({ user: userId, title, message, type, link });
  } catch (error) {
    logger.warn('Notification failed:', error.message);
    return null;
  }
}

export async function notifyMany(userIds, payload) {
  if (!userIds.length) return [];
  try {
    return await Notification.insertMany(userIds.map((userId) => ({ user: userId, ...payload })));
  } catch (error) {
    logger.warn('Bulk notification failed:', error.message);
    return [];
  }
}
