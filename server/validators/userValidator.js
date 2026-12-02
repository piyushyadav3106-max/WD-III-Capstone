import { body } from 'express-validator';
import { ROLES } from '../models/User.js';

export const updateProfileValidator = [
  body('name').optional().isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('phone').optional({ nullable: true }).isString().trim().isLength({ max: 20 }).withMessage('Phone is too long'),
];

export const updateUserValidator = [
  body('name').optional().isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('phone').optional({ nullable: true }).isString().trim().isLength({ max: 20 }).withMessage('Phone is too long'),
  body('role').optional().isIn(ROLES).withMessage('Invalid role'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
];
