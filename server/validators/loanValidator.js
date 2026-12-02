import { body } from 'express-validator';
import { objectIdBody } from './helpers.js';

export const borrowValidator = [
  objectIdBody('bookId'),
  body('userId').optional({ nullable: true }).matches(/^[0-9a-fA-F]{24}$/).withMessage('Invalid user'),
  body('notes').optional({ nullable: true }).isString().trim().isLength({ max: 300 }).withMessage('Notes are too long'),
];

export const returnValidator = [
  body('notes').optional({ nullable: true }).isString().trim().isLength({ max: 300 }).withMessage('Notes are too long'),
];
