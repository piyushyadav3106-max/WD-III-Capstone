import { badRequest } from './api.js';

const SORTABLE = new Set(['createdAt', 'updatedAt', 'title', 'author', 'name', 'issuedAt', 'dueDate', 'publishedYear']);

export function parsePagination(query = {}, defaultLimit = 10, maxLimit = 100) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  const sortBy = SORTABLE.has(query.sortBy) ? query.sortBy : 'createdAt';
  const order = String(query.order || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  return { page, limit, skip: (page - 1) * limit, sortBy, order };
}

export function paginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 0,
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}

export function assertObjectId(id, label = 'id') {
  if (!/^[0-9a-fA-F]{24}$/.test(String(id || ''))) throw badRequest(`Invalid ${label}`);
  return String(id);
}
