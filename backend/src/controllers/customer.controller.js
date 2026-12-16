import * as customerService from '../services/customer.service.js';
import * as userRepo from '../repositories/user.repository.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProducts = asyncHandler(async (req, res) => {
  const { products, meta } = await customerService.searchStorefrontProducts(
    req.supabaseAdmin,
    req.query
  );
  return sendSuccess(res, { data: { products }, meta });
});

export const getProductDetail = asyncHandler(async (req, res) => {
  const data = await customerService.getProductDetails(
    req.supabaseAdmin,
    req.params.shopProductId
  );
  return sendSuccess(res, { data });
});

export const notifyOutOfStock = asyncHandler(async (req, res) => {
  const subscription = await customerService.subscribeStockNotification(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.shopProductId,
    req.body.pincode
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Restock alert saved.',
    data: { subscription },
  });
});

export const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await userRepo.listAddressesByUser(req.supabaseAdmin, req.user.user_id);
  return sendSuccess(res, { data: { addresses } });
});

export const createAddress = asyncHandler(async (req, res) => {
  const { label, fullName, phone, street, landmark = '', city, state, pincode, isDefault = false } =
    req.body;
  if (isDefault) {
    await userRepo.clearDefaultAddress(req.supabaseAdmin, req.user.user_id);
  }
  const address = await userRepo.insertAddress(req.supabaseAdmin, {
    user_id: req.user.user_id,
    label,
    full_name: fullName,
    phone: String(phone).replace(/\D/g, '').slice(-10),
    street,
    landmark,
    city,
    state,
    pincode,
    is_default: Boolean(isDefault),
  });
  return sendSuccess(res, { statusCode: 201, message: 'Address saved.', data: { address } });
});

export const updateAddress = asyncHandler(async (req, res) => {
  if (req.body.isDefault) {
    await userRepo.clearDefaultAddress(req.supabaseAdmin, req.user.user_id);
  }
  const updates = {};
  if (req.body.label !== undefined) updates.label = req.body.label;
  if (req.body.fullName !== undefined) updates.full_name = req.body.fullName;
  if (req.body.phone !== undefined) updates.phone = String(req.body.phone).replace(/\D/g, '').slice(-10);
  if (req.body.street !== undefined) updates.street = req.body.street;
  if (req.body.landmark !== undefined) updates.landmark = req.body.landmark;
  if (req.body.city !== undefined) updates.city = req.body.city;
  if (req.body.state !== undefined) updates.state = req.body.state;
  if (req.body.pincode !== undefined) updates.pincode = req.body.pincode;
  if (req.body.isDefault !== undefined) updates.is_default = Boolean(req.body.isDefault);

  const address = await userRepo.updateAddressById(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.addressId,
    updates
  );
  return sendSuccess(res, { message: 'Address updated.', data: { address } });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  await userRepo.deleteAddressById(req.supabaseAdmin, req.user.user_id, req.params.addressId);
  return sendSuccess(res, { message: 'Address removed.', data: { deleted: true } });
});

export const getCart = asyncHandler(async (req, res) => {
  const data = await customerService.getCartSummary(req.supabaseAdmin, req.user.user_id);
  return sendSuccess(res, { data });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const item = await customerService.addCartItem(
    req.supabaseAdmin,
    req.user.user_id,
    req.body.shopProductId,
    req.body.quantity ?? 1
  );
  return sendSuccess(res, { statusCode: 201, message: 'Cart updated.', data: { item } });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const data = await customerService.updateCartItem(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.cartItemId,
    req.body.quantity
  );
  return sendSuccess(res, { data });
});

export const deleteCartItem = asyncHandler(async (req, res) => {
  await customerService.updateCartItem(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.cartItemId,
    0
  );
  return sendSuccess(res, { message: 'Cart item removed.', data: { removed: true } });
});

export const validateOffer = asyncHandler(async (req, res) => {
  const data = await customerService.validateOffer(
    req.supabaseAdmin,
    req.body.code,
    req.body.subtotal
  );
  return sendSuccess(res, { data });
});

export const checkout = asyncHandler(async (req, res) => {
  const data = await customerService.placeCheckoutOrder(
    req.supabaseAdmin,
    req.user.user_id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Order placed successfully.',
    data,
  });
});

export const listOrders = asyncHandler(async (req, res) => {
  const orders = await customerService.getCustomerOrders(
    req.supabaseAdmin,
    req.user.user_id,
    req.query
  );
  return sendSuccess(res, { data: { orders } });
});

export const getOrderDetail = asyncHandler(async (req, res) => {
  const order = await customerService.getOrderDetails(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.orderId
  );
  return sendSuccess(res, { data: { order } });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await customerService.cancelCustomerOrder(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.orderId,
    req.body.reason
  );
  return sendSuccess(res, { message: 'Order cancelled.', data: { order } });
});

export const getInvoice = asyncHandler(async (req, res) => {
  const invoice = await customerService.getOrderInvoice(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.orderId
  );
  return sendSuccess(res, { data: { invoice } });
});

export const requestReturn = asyncHandler(async (req, res) => {
  const ticket = await customerService.requestReturnOrReplacement(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.orderId,
    req.body
  );
  return sendSuccess(res, { statusCode: 201, message: 'Request submitted.', data: { ticket } });
});

export const rateProduct = asyncHandler(async (req, res) => {
  const rating = await customerService.ratePurchasedProduct(
    req.supabaseAdmin,
    req.user.user_id,
    req.body
  );
  return sendSuccess(res, { statusCode: 201, message: 'Rating saved.', data: { rating } });
});
