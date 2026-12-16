import { Router } from 'express';
import * as customerController from '../controllers/customer.controller.js';
import { requireAuth, requireSupabase } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  validateAddressPayload,
  validateCartItemPayload,
  validateCheckoutPayload,
  validatePincodeQuery,
  validateRatingPayload,
  validateReturnPayload,
} from '../validators/customer.validator.js';

const router = Router();

// Public storefront endpoints (requires 6-digit pincode for 1-level neighbor fallback)
router.get(
  '/products',
  requireSupabase,
  validateRequest(validatePincodeQuery, 'query'),
  customerController.getProducts
);
router.get('/products/:shopProductId', requireSupabase, customerController.getProductDetail);

// Authenticated customer endpoints
router.use(requireAuth);

router.post('/products/:shopProductId/notify', customerController.notifyOutOfStock);

router.get('/addresses', customerController.listAddresses);
router.post(
  '/addresses',
  validateRequest((body) => validateAddressPayload(body, false)),
  customerController.createAddress
);
router.patch(
  '/addresses/:addressId',
  validateRequest((body) => validateAddressPayload(body, true)),
  customerController.updateAddress
);
router.delete('/addresses/:addressId', customerController.deleteAddress);

router.get('/cart', customerController.getCart);
router.post('/cart/items', validateRequest(validateCartItemPayload), customerController.addCartItem);
router.patch('/cart/items/:cartItemId', customerController.updateCartItem);
router.delete('/cart/items/:cartItemId', customerController.deleteCartItem);

router.post('/offers/validate', customerController.validateOffer);
router.post('/orders/checkout', validateRequest(validateCheckoutPayload), customerController.checkout);
router.get('/orders', customerController.listOrders);
router.get('/orders/:orderId', customerController.getOrderDetail);
router.post('/orders/:orderId/cancel', customerController.cancelOrder);
router.get('/orders/:orderId/invoice', customerController.getInvoice);
router.post(
  '/orders/:orderId/returns',
  validateRequest(validateReturnPayload),
  customerController.requestReturn
);

router.post('/ratings', validateRequest(validateRatingPayload), customerController.rateProduct);

export default router;
