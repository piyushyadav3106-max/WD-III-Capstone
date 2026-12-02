import { body, param } from 'express-validator';

export const strongPassword = (field = 'password') =>
  body(field)
    .isString()
    .withMessage('Password must be text')
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number');

export const emailField = (field = 'email') =>
  body(field).isEmail().withMessage('Please provide a valid email').normalizeEmail();

export const objectIdParam = (field = 'id') =>
  param(field).matches(/^[0-9a-fA-F]{24}$/).withMessage(`Invalid ${field}`);

export const objectIdBody = (field) =>
  body(field).matches(/^[0-9a-fA-F]{24}$/).withMessage(`Invalid ${field}`);

export const trimmedString = (field, { min = 1, max = 255, required = true } = {}) => {
  const chain = body(field).isString().withMessage(`${field} must be text`).trim().isLength({ min, max });
  if (required) return chain.withMessage(`${field} must be between ${min} and ${max} characters`);
  return chain.optional().withMessage(`${field} must be between ${min} and ${max} characters`);
};
