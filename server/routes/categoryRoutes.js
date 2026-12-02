import { Router } from 'express';
import {
  createCategory, deleteCategory, getCategory, listCategories, updateCategory,
} from '../controllers/categoryController.js';
import { createCategoryValidator, updateCategoryValidator } from '../validators/categoryValidator.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { objectIdParam } from '../validators/helpers.js';

const router = Router();
router.use(protect);

router.get('/', listCategories);
router.get('/:id', objectIdParam(), validate, getCategory);
router.post('/', authorize('librarian', 'admin'), createCategoryValidator, validate, createCategory);
router.put('/:id', authorize('librarian', 'admin'), objectIdParam(), updateCategoryValidator, validate, updateCategory);
router.delete('/:id', authorize('librarian', 'admin'), objectIdParam(), validate, deleteCategory);

export default router;
