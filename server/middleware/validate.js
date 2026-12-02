import { validationResult } from 'express-validator';
import { badRequest } from '../utils/api.js';

export const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array({ onlyFirstError: true }).map((error) => ({
    field: error.path || error.param,
    message: error.msg,
  }));
  return next(badRequest('Please correct the highlighted fields', errors));
};
