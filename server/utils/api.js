export class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const badRequest = (message = 'Invalid request', errors = []) => new ApiError(400, message, errors);
export const unauthorized = (message = 'Authentication required') => new ApiError(401, message);
export const forbidden = (message = 'You do not have permission to perform this action') => new ApiError(403, message);
export const notFound = (message = 'Resource not found') => new ApiError(404, message);
export const conflict = (message = 'Resource conflict') => new ApiError(409, message);

export function success(res, { status = 200, message = 'Operation completed successfully', data = {}, meta } = {}) {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

export function failure(res, { status = 500, message = 'Something went wrong', errors = [] } = {}) {
  return res.status(status).json({ success: false, message, errors });
}
