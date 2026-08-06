import { PaginationParams, PaginationMeta } from '../types/common.types';

const ALLOWED_SORT_ORDERS = new Set(['asc', 'desc']);

export const getPaginationParams = (query: Record<string, unknown>): PaginationParams => {
  const page = Math.max(1, parseInt(String(query.page || '1')) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(query.limit || '10')) || 10));
  const sortBy = typeof query.sortBy === 'string' ? query.sortBy : 'createdAt';
  const sortOrder = ALLOWED_SORT_ORDERS.has(String(query.sortOrder)) ? String(query.sortOrder) as 'asc' | 'desc' : 'desc';

  return { page, limit, sortBy, sortOrder };
};

export const getPaginationMeta = (total: number, params: PaginationParams): PaginationMeta => {
  const totalPages = Math.ceil(total / params.limit);
  return {
    page: params.page,
    limit: params.limit,
    total,
    totalPages,
    hasNext: params.page < totalPages,
    hasPrev: params.page > 1,
  };
};
