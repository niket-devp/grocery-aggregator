import AppError from './AppError.js';

export function unwrapSupabase(result, notFoundMessage = 'Requested resource not found.') {
  const { data, error } = result || {};
  if (!error) return data;

  if (error.code === '23505') {
    throw new AppError(error.message || 'Duplicate record conflict.', 409, 'DUPLICATE_CONFLICT');
  }
  if (error.code === 'PGRST116') {
    throw new AppError(notFoundMessage, 404, 'NOT_FOUND');
  }
  if (error.code === '23503' || error.code === '23514') {
    throw new AppError(error.message || 'Database constraint violated.', 400, 'CONSTRAINT_ERROR');
  }

  throw new AppError(error.message || 'Database operation failed.', 500, 'DATABASE_ERROR');
}
