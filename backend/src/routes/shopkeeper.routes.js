import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import * as shopkeeperController from '../controllers/shopkeeper.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  validateProductRequestPayload,
  validateShopProductPayload,
  validateShopRegistration,
} from '../validators/shopkeeper.validator.js';

const router = Router();

router.use(requireAuth);

// Any signed-in user may submit or check shop onboarding for Admin approval
router.get('/my-application', shopkeeperController.getMyApplication);
router.post(
  '/register',
  validateRequest(validateShopRegistration),
  shopkeeperController.registerShop
);

router.use(requireRole(ROLES.SHOPKEEPER));

router.get('/profile', shopkeeperController.getProfile);
router.patch('/profile', shopkeeperController.updateProfile);

router.get('/catalog', shopkeeperController.getCommonCatalog);
router.post('/permissions/request', shopkeeperController.requestPermission);
router.get('/product-requests', shopkeeperController.listProductRequests);
router.post(
  '/product-requests',
  validateRequest(validateProductRequestPayload),
  shopkeeperController.requestProduct
);

router.get('/products', shopkeeperController.listProducts);
router.post(
  '/products',
  validateRequest((body) => validateShopProductPayload(body, false)),
  shopkeeperController.addProduct
);
router.patch(
  '/products/:shopProductId',
  validateRequest((body) => validateShopProductPayload(body, true)),
  shopkeeperController.updateProduct
);
router.delete('/products/:shopProductId', shopkeeperController.deleteProduct);

router.get('/orders', shopkeeperController.listOrders);
router.post('/orders/:shopOrderId/accept', shopkeeperController.acceptOrder);
router.post('/orders/:shopOrderId/reject', shopkeeperController.rejectOrder);
router.patch('/orders/:shopOrderId/status', shopkeeperController.updateOrderStatus);

router.post('/returns/:returnId/receive', shopkeeperController.receiveReturn);
router.get('/reports/sales', shopkeeperController.getSalesReport);

export default router;
