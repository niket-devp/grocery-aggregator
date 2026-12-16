import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import * as deliveryController from '../controllers/delivery.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  validateAssignmentResponse,
  validateDeliveryAvailability,
  validateDeliveryRegistration,
} from '../validators/delivery.validator.js';

const router = Router();

router.use(requireAuth);

// Any signed-in user may apply as a delivery partner pending Admin approval
router.post(
  '/register',
  validateRequest(validateDeliveryRegistration),
  deliveryController.register
);

router.use(requireRole(ROLES.DELIVERY_PARTNER));

router.get('/profile', deliveryController.getProfile);
router.patch(
  '/profile',
  validateRequest(validateDeliveryAvailability),
  deliveryController.updateProfile
);

router.get('/assignments', deliveryController.listAssignments);
router.post(
  '/assignments/:assignmentId/respond',
  validateRequest(validateAssignmentResponse),
  deliveryController.respondRequest
);
router.post('/assignments/:assignmentId/pickup', deliveryController.confirmPickup);
router.post('/assignments/:assignmentId/deliver', deliveryController.confirmDelivery);

router.get('/earnings', deliveryController.getEarnings);

export default router;
