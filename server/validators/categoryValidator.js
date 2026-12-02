import { body } from 'express-validator';
import { trimmedString } from './helpers.js';

export const createCategoryValidator = [
  trimmedString('name', { min: 2, max: 60 }),
  body('description').optional({ nullable: true }).isString().trim().isLength({ max: 300 }).withMessage('Description is too long'),
  body('color').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Color must be a hex value'),
];

export const updateCategoryValidator = [
  trimmedString('name', { min: 2, max: 60, required: false }),
  body('description').optional({ nullable: true }).isString().trim().isLength({ max: 300 }).withMessage('Description is too long'),
  body('color').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Color must be a hex value'),
];
