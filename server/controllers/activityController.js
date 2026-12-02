import ActivityLog from '../models/ActivityLog.js';
import { success } from '../utils/api.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parsePagination, paginationMeta } from '../utils/pagination.js';

export const listActivity = asyncHandler(async (req, res) => {
  const { page, limit, skip, order } = parsePagination(req.query, 20);
  const filter = {};
  if (req.query.action) filter.action = String(req.query.action);
  if (req.query.entity) filter.entity = String(req.query.entity);
  const q = String(req.query.q || '').trim();
  if (q) filter.description = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const [logs, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: order }).skip(skip).limit(limit).lean(),
    ActivityLog.countDocuments(filter),
  ]);
  return success(res, { message: 'Activity log retrieved', data: { activities: logs }, meta: paginationMeta(page, limit, total) });
});
