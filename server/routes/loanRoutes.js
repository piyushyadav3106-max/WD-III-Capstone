import { Router } from 'express';
import { borrow, getLoan, listLoans, renewLoan, returnLoan } from '../controllers/loanController.js';
import { borrowValidator, returnValidator } from '../validators/loanValidator.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { objectIdParam } from '../validators/helpers.js';

const router = Router();
router.use(protect);

router.get('/', listLoans);
router.post('/', borrowValidator, validate, borrow);
router.patch('/:id/return', authorize('librarian', 'admin'), objectIdParam(), returnValidator, validate, returnLoan);
router.patch('/:id/renew', objectIdParam(), validate, renewLoan);
router.get('/:id', objectIdParam(), validate, getLoan);

export default router;
