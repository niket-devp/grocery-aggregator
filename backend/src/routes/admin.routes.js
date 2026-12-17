import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import * as adminController from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  validateAccountStatus,
  validateAdminDeliveryPartnerPayload,
  validateAdminShopkeeperPayload,
  validateApprovalStatus,
  validateMarginPayload,
  validateMasterProductPayload,
  validatePincodeNeighborPayload,
  validatePincodeRulePayload,
} from '../validators/admin.validator.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get('/shopkeepers', adminController.listShopkeepers);
router.post(
  '/shopkeepers',
  validateRequest((body) => validateAdminShopkeeperPayload(body, false)),
  adminController.createShopkeeper
);
router.patch(
  '/shopkeepers/:shopId',
  validateRequest((body) => validateAdminShopkeeperPayload(body, true)),
  adminController.updateShopkeeper
);
router.patch(
  '/shopkeepers/:shopId/status',
  validateRequest(validateAccountStatus),
  adminController.updateShopkeeperStatus
);
router.delete('/shopkeepers/:shopId', adminController.deleteShopkeeper);

router.get('/customers', adminController.listCustomers);
router.patch('/customers/:userId/status', adminController.updateCustomerStatus);

router.get('/documents', adminController.listDocuments);
router.patch(
  '/documents/:docId/verify',
  validateRequest(validateApprovalStatus),
  adminController.verifyDocument
);

router.get('/products', adminController.listProducts);
router.post(
  '/products',
  validateRequest((body) => validateMasterProductPayload(body, false)),
  adminController.createProduct
);
router.patch(
  '/products/:productId',
  validateRequest((body) => validateMasterProductPayload(body, true)),
  adminController.updateProduct
);
router.delete('/products/:productId', adminController.deleteProduct);
router.put(
  '/products/:productId/pincode-rules',
  validateRequest(validatePincodeRulePayload),
  adminController.setProductPincodeRule
);
router.delete('/products/:productId/pincode-rules/:pincode', adminController.deleteProductPincodeRule);

router.get('/pincode-neighbors', adminController.listPincodeNeighbors);
router.post(
  '/pincode-neighbors',
  validateRequest(validatePincodeNeighborPayload),
  adminController.upsertPincodeNeighbor
);
router.delete('/pincode-neighbors/:id', adminController.deletePincodeNeighbor);

router.get('/requests', adminController.listRequests);
router.patch(
  '/permissions/:id',
  validateRequest(validateApprovalStatus),
  adminController.resolvePermission
);
router.patch(
  '/product-requests/:id',
  validateRequest(validateApprovalStatus),
  adminController.resolveProductRequest
);

router.get('/stock', adminController.listStock);
router.post('/stock/notify', adminController.notifyShopLowStock);

router.get('/orders', adminController.listOrders);
router.post('/orders/:orderId/reassign', adminController.reassignOrder);
router.post('/orders/:orderId/assign-delivery', adminController.assignDelivery);

router.get('/delivery-partners', adminController.listDeliveryPartners);
router.post(
  '/delivery-partners',
  validateRequest((body) => validateAdminDeliveryPartnerPayload(body, false)),
  adminController.createDeliveryPartner
);
router.patch(
  '/delivery-partners/:partnerId',
  validateRequest((body) => validateAdminDeliveryPartnerPayload(body, true)),
  adminController.updateDeliveryPartner
);
router.patch(
  '/delivery-partners/:partnerId/status',
  validateRequest(validateAccountStatus),
  adminController.updateDeliveryPartnerStatus
);
router.delete('/delivery-partners/:partnerId', adminController.deleteDeliveryPartner);

router.get('/margins', adminController.listMargins);
router.put('/margins', validateRequest(validateMarginPayload), adminController.saveMargin);

router.get('/reports/revenue', adminController.getRevenueReport);
router.patch('/orders/:orderId/settlement-paid', adminController.markSettlementPaid);

export default router;
