import { Router } from 'express';
import { checkEmail, login, logout, me, register } from '../controllers/authController.js';
import { loginValidator, registerValidator } from '../validators/authValidator.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/register', registerValidator, validate, register);
router.post('/login', loginValidator, validate, login);
router.get('/check-email', protect, checkEmail);
router.post('/logout', protect, logout);
router.get('/me', protect, me);

export default router;
