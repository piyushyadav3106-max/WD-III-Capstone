import { Router } from 'express';
import {
  createBook, deleteBook, getBook, getBookLoans, listBooks, updateBook,
} from '../controllers/bookController.js';
import { createBookValidator, updateBookValidator } from '../validators/bookValidator.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { objectIdParam } from '../validators/helpers.js';

const router = Router();
router.use(protect);

router.get('/', listBooks);
router.get('/:id', objectIdParam(), validate, getBook);
router.post('/', authorize('librarian', 'admin'), createBookValidator, validate, createBook);
router.put('/:id', authorize('librarian', 'admin'), objectIdParam(), updateBookValidator, validate, updateBook);
router.delete('/:id', authorize('librarian', 'admin'), objectIdParam(), validate, deleteBook);
router.get('/:id/loans', authorize('librarian', 'admin'), objectIdParam(), validate, getBookLoans);

export default router;
