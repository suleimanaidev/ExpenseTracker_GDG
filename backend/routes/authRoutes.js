import { Router } from 'express';
import { z } from 'zod';
import {
  register,
  login,
  logout,
  refresh,
  getMe,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  loginEmailLimiter,
  loginIpLimiter,
  passwordResetEmailLimiter,
  passwordResetIpLimiter,
  passwordResetSubmitLimiter,
  refreshLimiter,
  registerLimiter,
} from '../middleware/rateLimiters.js';

const router = Router();
const registerSchema = {
  body: z.object({
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters long'),
    fullName: z.string().optional(),
  }),
};

const forgotPasswordSchema = {
  body: z.object({
    email: z.string().trim().email('Please enter a valid email address'),
  }),
};

const resetPasswordSchema = {
  body: z.object({
    token: z.string().trim().min(20, 'This reset link is not valid'),
    password: z.string().min(8, 'Password must be at least 8 characters long'),
  }),
};

const loginSchema = {
  body: z.object({
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
};

router.post('/register', registerLimiter, validate(registerSchema), register);
// Two independent budgets: one per IP, one per email, so a single account cannot be
// guessed from many addresses and a shared IP is not locked out by one user's typos.
router.post('/login', loginIpLimiter, loginEmailLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.post('/refresh', refreshLimiter, refresh);

// Forgot / reset password. Both answer without revealing whether an email exists.
router.post(
  '/forgot-password',
  passwordResetIpLimiter,
  passwordResetEmailLimiter,
  validate(forgotPasswordSchema),
  forgotPassword
);
router.post(
  '/reset-password',
  passwordResetSubmitLimiter,
  validate(resetPasswordSchema),
  resetPassword
);
router.get('/me', authenticate, getMe);

export default router;
