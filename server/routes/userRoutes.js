import { Router } from 'express';
import {
  changePassword, deleteUser, getMe, getUser, listUsers, updateMe, updateUser,
} from '../controllers/userController.js';
import { changePasswordValidator } from '../validators/authValidator.js';
import { updateProfileValidator, updateUserValidator } from '../validators/userValidator.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { objectIdParam } from '../validators/helpers.js';

const router = Router();
router.use(protect);

router.get('/me', getMe);
router.put('/me', updateProfileValidator, validate, updateMe);
router.put('/me/password', changePasswordValidator, validate, changePassword);

router.get('/', authorize('librarian', 'admin'), listUsers);
router.get('/:id', authorize('librarian', 'admin'), objectIdParam(), validate, getUser);
router.put('/:id', authorize('admin'), objectIdParam(), updateUserValidator, validate, updateUser);
router.delete('/:id', authorize('admin'), objectIdParam(), validate, deleteUser);

export default router;
