import * as adminService from '../services/admin.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listShopkeepers = asyncHandler(async (req, res) => {
  const shopkeepers = await adminService.getShopkeepers(req.supabaseAdmin, req.query.status || '');
  return sendSuccess(res, { data: { shopkeepers } });
});

export const createShopkeeper = asyncHandler(async (req, res) => {
  const data = await adminService.createShopkeeper(req.supabaseAdmin, req.user.user_id, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Shopkeeper created.', data });
});

export const updateShopkeeper = asyncHandler(async (req, res) => {
  const shopkeeper = await adminService.updateShopkeeper(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.shopId,
    req.body
  );
  return sendSuccess(res, { message: 'Shopkeeper updated.', data: { shopkeeper } });
});

export const updateShopkeeperStatus = asyncHandler(async (req, res) => {
  const shopkeeper = await adminService.setShopkeeperStatus(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.shopId,
    req.body.status
  );
  return sendSuccess(res, { message: 'Shopkeeper status updated.', data: { shopkeeper } });
});

export const deleteShopkeeper = asyncHandler(async (req, res) => {
  const data = await adminService.removeShopkeeper(req.supabaseAdmin, req.params.shopId);
  return sendSuccess(res, { message: 'Shopkeeper removed.', data });
});

export const listCustomers = asyncHandler(async (req, res) => {
  const customers = await adminService.getCustomers(req.supabaseAdmin);
  return sendSuccess(res, { data: { customers } });
});

export const updateCustomerStatus = asyncHandler(async (req, res) => {
  const customer = await adminService.setCustomerAccountStatus(
    req.supabaseAdmin,
    req.params.userId,
    req.body.isActive
  );
  return sendSuccess(res, { message: 'Customer status updated.', data: { customer } });
});

export const listDocuments = asyncHandler(async (req, res) => {
  const documents = await adminService.getDocuments(req.supabaseAdmin, req.query);
  return sendSuccess(res, { data: { documents } });
});

export const verifyDocument = asyncHandler(async (req, res) => {
  const document = await adminService.verifyDocument(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.docId,
    req.body
  );
  return sendSuccess(res, { message: 'Document verified.', data: { document } });
});

export const listProducts = asyncHandler(async (req, res) => {
  const data = await adminService.getMasterCatalog(req.supabaseAdmin);
  return sendSuccess(res, { data });
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await adminService.createMasterProduct(req.supabaseAdmin, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Master product created.', data: { product } });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await adminService.updateMasterProduct(
    req.supabaseAdmin,
    req.params.productId,
    req.body
  );
  return sendSuccess(res, { message: 'Master product updated.', data: { product } });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const data = await adminService.removeMasterProduct(req.supabaseAdmin, req.params.productId);
  return sendSuccess(res, { message: 'Master product removed.', data });
});

export const setProductPincodeRule = asyncHandler(async (req, res) => {
  const rule = await adminService.setPincodeRule(
    req.supabaseAdmin,
    req.params.productId,
    req.body
  );
  return sendSuccess(res, { message: 'Pincode access rule updated.', data: { rule } });
});

export const deleteProductPincodeRule = asyncHandler(async (req, res) => {
  const data = await adminService.deletePincodeRule(
    req.supabaseAdmin,
    req.params.productId,
    req.params.pincode
  );
  return sendSuccess(res, { message: 'Pincode access rule removed.', data });
});

export const listPincodeNeighbors = asyncHandler(async (req, res) => {
  const neighbors = await adminService.getPincodeNeighbors(
    req.supabaseAdmin,
    req.query.sourcePincode || ''
  );
  return sendSuccess(res, { data: { neighbors } });
});

export const upsertPincodeNeighbor = asyncHandler(async (req, res) => {
  const neighbor = await adminService.savePincodeNeighbor(req.supabaseAdmin, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Neighbor pincode saved.', data: { neighbor } });
});

export const deletePincodeNeighbor = asyncHandler(async (req, res) => {
  const data = await adminService.removePincodeNeighbor(req.supabaseAdmin, req.params.id);
  return sendSuccess(res, { message: 'Neighbor mapping removed.', data });
});

export const listRequests = asyncHandler(async (req, res) => {
  const data = await adminService.getPermissionsAndRequests(req.supabaseAdmin);
  return sendSuccess(res, { data });
});

export const resolvePermission = asyncHandler(async (req, res) => {
  const permission = await adminService.resolvePermission(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.id,
    req.body.status
  );
  return sendSuccess(res, { message: 'Permission updated.', data: { permission } });
});

export const resolveProductRequest = asyncHandler(async (req, res) => {
  const productRequest = await adminService.resolveProductRequest(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.id,
    req.body.status
  );
  return sendSuccess(res, { message: 'Product request updated.', data: { productRequest } });
});

export const listStock = asyncHandler(async (req, res) => {
  const stock = await adminService.getShopStockMonitor(req.supabaseAdmin, {
    shopId: req.query.shopId || '',
    lowStockOnly: req.query.lowStockOnly === 'true',
  });
  return sendSuccess(res, { data: { stock } });
});

export const notifyShopLowStock = asyncHandler(async (req, res) => {
  const notification = await adminService.sendLowStockAlert(req.supabaseAdmin, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Alert sent to shopkeeper.', data: { notification } });
});

export const listOrders = asyncHandler(async (req, res) => {
  const orders = await adminService.getOrders(req.supabaseAdmin, req.query);
  return sendSuccess(res, { data: { orders } });
});

export const reassignOrder = asyncHandler(async (req, res) => {
  const order = await adminService.reassignOrderToShop(
    req.supabaseAdmin,
    req.params.orderId,
    req.body
  );
  return sendSuccess(res, { message: 'Order reassigned.', data: { order } });
});

export const assignDelivery = asyncHandler(async (req, res) => {
  const assignment = await adminService.assignDeliveryPartner(
    req.supabaseAdmin,
    req.params.orderId,
    req.body
  );
  return sendSuccess(res, { statusCode: 201, message: 'Delivery partner assigned.', data: { assignment } });
});

export const listDeliveryPartners = asyncHandler(async (req, res) => {
  const deliveryPartners = await adminService.getDeliveryPartners(
    req.supabaseAdmin,
    req.query.status || ''
  );
  return sendSuccess(res, { data: { deliveryPartners } });
});

export const createDeliveryPartner = asyncHandler(async (req, res) => {
  const data = await adminService.createDeliveryPartner(
    req.supabaseAdmin,
    req.user.user_id,
    req.body
  );
  return sendSuccess(res, { statusCode: 201, message: 'Delivery partner created.', data });
});

export const updateDeliveryPartner = asyncHandler(async (req, res) => {
  const deliveryPartner = await adminService.updateDeliveryPartner(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.partnerId,
    req.body
  );
  return sendSuccess(res, { message: 'Delivery partner updated.', data: { deliveryPartner } });
});

export const deleteDeliveryPartner = asyncHandler(async (req, res) => {
  const data = await adminService.removeDeliveryPartner(req.supabaseAdmin, req.params.partnerId);
  return sendSuccess(res, { message: 'Delivery partner removed.', data });
});

export const updateDeliveryPartnerStatus = asyncHandler(async (req, res) => {
  const deliveryPartner = await adminService.setDeliveryPartnerStatus(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.partnerId,
    req.body.status
  );
  return sendSuccess(res, { message: 'Delivery partner status updated.', data: { deliveryPartner } });
});

export const listMargins = asyncHandler(async (req, res) => {
  const margins = await adminService.getMargins(req.supabaseAdmin);
  return sendSuccess(res, { data: { margins } });
});

export const saveMargin = asyncHandler(async (req, res) => {
  const margin = await adminService.saveMargin(req.supabaseAdmin, req.body);
  return sendSuccess(res, { message: 'Margin configuration saved.', data: { margin } });
});

export const getRevenueReport = asyncHandler(async (req, res) => {
  const report = await adminService.getRevenueReport(req.supabaseAdmin, req.query);
  return sendSuccess(res, { data: { report } });
});

export const markSettlementPaid = asyncHandler(async (req, res) => {
  const order = await adminService.markSettlementPaid(req.supabaseAdmin, req.params.orderId);
  return sendSuccess(res, { message: 'Settlement marked paid.', data: { order } });
});
