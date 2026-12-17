import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { requireAuth, requireSupabase } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  validateChangePassword,
  validateLogin,
  validateProfileUpdate,
  validateSignup,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/signup', requireSupabase, validateRequest(validateSignup), authController.signup);
router.post('/login', requireSupabase, validateRequest(validateLogin), authController.login);
router.post('/forgot-password', requireSupabase, authController.forgotPassword);
router.post('/logout', requireAuth, authController.logout);

router.get('/profile', requireAuth, authController.getProfile);
router.patch(
  '/profile',
  requireAuth,
  validateRequest(validateProfileUpdate),
  authController.updateProfile
);
router.post(
  '/change-password',
  requireAuth,
  validateRequest(validateChangePassword),
  authController.changePassword
);

router.get('/notifications', requireAuth, authController.listNotifications);
router.patch('/notifications/:id/read', requireAuth, authController.markNotificationRead);
router.delete('/notifications/:id', requireAuth, authController.deleteNotification);

export default router;
