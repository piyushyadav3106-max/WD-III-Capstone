import { body } from 'express-validator';
import { objectIdBody, trimmedString } from './helpers.js';

const isbn = body('isbn')
  .matches(/^(97[89])?[0-9]{9}[0-9Xx]$/)
  .withMessage('Please provide a valid 10 or 13 digit ISBN');

const copiesTotal = body('copiesTotal')
  .isInt({ min: 1, max: 1000 })
  .withMessage('Total copies must be a number between 1 and 1000');

export const createBookValidator = [
  trimmedString('title', { min: 2, max: 180 }),
  trimmedString('author', { min: 2, max: 120 }),
  isbn,
  objectIdBody('category'),
  body('description').optional({ nullable: true }).isString().trim().isLength({ max: 1200 }).withMessage('Description is too long'),
  body('publisher').optional({ nullable: true }).isString().trim().isLength({ max: 120 }).withMessage('Publisher is too long'),
  body('publishedYear').optional({ nullable: true }).isInt({ min: 1450, max: 2100 }).withMessage('Invalid published year'),
  trimmedString('shelf', { min: 1, max: 40 }),
  copiesTotal,
  body('coverColor').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Cover color must be a hex value'),
];

export const updateBookValidator = [
  trimmedString('title', { min: 2, max: 180, required: false }),
  trimmedString('author', { min: 2, max: 120, required: false }),
  isbn.optional(),
  objectIdBody('category').optional(),
  body('description').optional({ nullable: true }).isString().trim().isLength({ max: 1200 }).withMessage('Description is too long'),
  body('publisher').optional({ nullable: true }).isString().trim().isLength({ max: 120 }).withMessage('Publisher is too long'),
  body('publishedYear').optional({ nullable: true }).isInt({ min: 1450, max: 2100 }).withMessage('Invalid published year'),
  trimmedString('shelf', { min: 1, max: 40, required: false }),
  copiesTotal.optional(),
  body('coverColor').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Cover color must be a hex value'),
];
