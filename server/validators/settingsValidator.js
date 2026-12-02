import { body } from 'express-validator';

export const updateSettingsValidator = [
  body('libraryName').optional().isString().trim().isLength({ min: 2, max: 100 }).withMessage('Library name must be 2-100 characters'),
  body('address').optional({ nullable: true }).isString().trim().isLength({ max: 200 }).withMessage('Address is too long'),
  body('phone').optional({ nullable: true }).isString().trim().isLength({ max: 40 }).withMessage('Phone is too long'),
  body('email').optional().isEmail().withMessage('Please provide a valid email'),
  body('description').optional({ nullable: true }).isString().trim().isLength({ max: 300 }).withMessage('Description is too long'),
  body('loanPeriodDays').optional().isInt({ min: 1, max: 90 }).withMessage('Loan period must be 1-90 days'),
  body('maxBooksPerMember').optional().isInt({ min: 1, max: 20 }).withMessage('Book limit must be 1-20'),
  body('finePerDay').optional().isFloat({ min: 0, max: 100 }).withMessage('Fine per day must be 0-100'),
  body('maxRenewals').optional().isInt({ min: 0, max: 5 }).withMessage('Renewal limit must be 0-5'),
];
