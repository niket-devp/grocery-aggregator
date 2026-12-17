import * as shopkeeperService from '../services/shopkeeper.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const registerShop = asyncHandler(async (req, res) => {
  const shop = await shopkeeperService.registerShop(req.supabaseAdmin, req.user, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Shop registration submitted.', data: { shop } });
});

export const getMyApplication = asyncHandler(async (req, res) => {
  const shop = await shopkeeperService.getMyApplication(req.supabaseAdmin, req.user.user_id);
  return sendSuccess(res, { data: { shop } });
});

export const getProfile = asyncHandler(async (req, res) => {
  const shop = await shopkeeperService.getShopProfile(req.supabaseAdmin, req.user.user_id);
  return sendSuccess(res, { data: { shop } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const shop = await shopkeeperService.updateShopProfile(
    req.supabaseAdmin,
    req.user.user_id,
    req.body
  );
  return sendSuccess(res, { message: 'Shop profile updated.', data: { shop } });
});

export const getCommonCatalog = asyncHandler(async (req, res) => {
  const data = await shopkeeperService.getCommonCatalog(req.supabaseAdmin, req.user.user_id);
  return sendSuccess(res, { data });
});

export const requestPermission = asyncHandler(async (req, res) => {
  const permission = await shopkeeperService.requestSellingPermission(
    req.supabaseAdmin,
    req.user.user_id,
    req.body.masterProductId
  );
  return sendSuccess(res, { statusCode: 201, message: 'Selling permission requested.', data: { permission } });
});

export const requestProduct = asyncHandler(async (req, res) => {
  const productRequest = await shopkeeperService.requestNewProduct(
    req.supabaseAdmin,
    req.user.user_id,
    req.body
  );
  return sendSuccess(res, { statusCode: 201, message: 'New product request submitted.', data: { productRequest } });
});

export const listProductRequests = asyncHandler(async (req, res) => {
  const productRequests = await shopkeeperService.listMyProductRequests(
    req.supabaseAdmin,
    req.user.user_id
  );
  return sendSuccess(res, { data: { productRequests } });
});

export const listProducts = asyncHandler(async (req, res) => {
  const products = await shopkeeperService.listMyProducts(req.supabaseAdmin, req.user.user_id);
  return sendSuccess(res, { data: { products } });
});

export const addProduct = asyncHandler(async (req, res) => {
  const product = await shopkeeperService.addMyProduct(
    req.supabaseAdmin,
    req.user.user_id,
    req.body
  );
  return sendSuccess(res, { statusCode: 201, message: 'Product added to store.', data: { product } });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await shopkeeperService.updateMyProduct(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.shopProductId,
    req.body
  );
  return sendSuccess(res, { message: 'Store product updated.', data: { product } });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const data = await shopkeeperService.deleteMyProduct(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.shopProductId
  );
  return sendSuccess(res, { message: 'Store product removed.', data });
});

export const listOrders = asyncHandler(async (req, res) => {
  const orders = await shopkeeperService.getShopOrders(
    req.supabaseAdmin,
    req.user.user_id,
    req.query.tab || ''
  );
  return sendSuccess(res, { data: { orders } });
});

export const acceptOrder = asyncHandler(async (req, res) => {
  const shopOrder = await shopkeeperService.acceptOrder(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.shopOrderId
  );
  return sendSuccess(res, { message: 'Order accepted and stock reserved.', data: { shopOrder } });
});

export const rejectOrder = asyncHandler(async (req, res) => {
  const shopOrder = await shopkeeperService.rejectOrder(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.shopOrderId,
    req.body.reason
  );
  return sendSuccess(res, { message: 'Order rejected.', data: { shopOrder } });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const shopOrder = await shopkeeperService.updateShopOrderStatus(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.shopOrderId,
    req.body.status
  );
  return sendSuccess(res, { message: 'Order status updated.', data: { shopOrder } });
});

export const receiveReturn = asyncHandler(async (req, res) => {
  const returnRecord = await shopkeeperService.receiveReturnedOrder(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.returnId
  );
  return sendSuccess(res, { message: 'Return received.', data: { returnRecord } });
});

export const getSalesReport = asyncHandler(async (req, res) => {
  const orders = await shopkeeperService.getSalesReport(
    req.supabaseAdmin,
    req.user.user_id,
    req.query
  );
  return sendSuccess(res, { data: { orders } });
});
