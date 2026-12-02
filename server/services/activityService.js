import ActivityLog from '../models/ActivityLog.js';
import { logger } from '../utils/logger.js';

export async function logActivity({ actor = null, actorName = 'System', action, entity, entityId = null, description }) {
  try {
    return await ActivityLog.create({ actor, actorName, action, entity, entityId, description });
  } catch (error) {
    // Auditing should never break the primary business operation.
    logger.warn('Activity log failed:', error.message);
    return null;
  }
}
