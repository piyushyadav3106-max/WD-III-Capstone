import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { ApiError, failure } from '../utils/api.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/env.js';

function handleMongooseError(error) {
  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
    return new ApiError(400, 'Validation failed', errors);
  }
  if (error instanceof mongoose.Error.CastError) {
    const message = `Invalid ${error.path}`;
    return new ApiError(400, message, [{ field: error.path, message }]);
  }
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'field';
    return new ApiError(409, `This ${field} is already in use`, [{ field, message: `${field} must be unique` }]);
  }
  return null;
}

export const errorHandler = (error, _req, res, _next) => {
  let normalized = error;

  if (error instanceof ApiError) normalized = error;
  else if ((normalized = handleMongooseError(error))) { /* normalized */ }
  else if (/Origin not allowed by CORS/.test(error?.message || '')) normalized = new ApiError(403, 'Origin not allowed by CORS');
  else if (error instanceof jwt.JsonWebTokenError) normalized = new ApiError(401, 'Invalid authentication token');
  else if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    normalized = new ApiError(400, 'Malformed JSON body');
  }

  if (!(normalized instanceof ApiError)) {
    logger.error('Unhandled error:', error?.stack || error);
    return failure(res, {
      status: 500,
      message: config.nodeEnv === 'production' ? 'Internal server error' : error?.message || 'Internal server error',
    });
  }

  if (normalized.statusCode >= 500) logger.error(normalized.message);

  return failure(res, {
    status: normalized.statusCode,
    message: normalized.message,
    errors: normalized.errors || [],
  });
};
