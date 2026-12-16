import * as deliveryService from '../services/delivery.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const deliveryPartner = await deliveryService.registerPartner(
    req.supabaseAdmin,
    req.user,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Delivery partner registration submitted.',
    data: { deliveryPartner },
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  const deliveryPartner = await deliveryService.getPartnerProfile(
    req.supabaseAdmin,
    req.user.user_id
  );
  return sendSuccess(res, { data: { deliveryPartner } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const deliveryPartner = await deliveryService.updatePartnerProfile(
    req.supabaseAdmin,
    req.user.user_id,
    req.body
  );
  return sendSuccess(res, { message: 'Profile updated.', data: { deliveryPartner } });
});

export const listAssignments = asyncHandler(async (req, res) => {
  const assignments = await deliveryService.listAssignments(
    req.supabaseAdmin,
    req.user.user_id,
    req.query.status || ''
  );
  return sendSuccess(res, { data: { assignments } });
});

export const respondRequest = asyncHandler(async (req, res) => {
  const assignment = await deliveryService.respondToRequest(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.assignmentId,
    req.body.action
  );
  return sendSuccess(res, { message: 'Response recorded.', data: { assignment } });
});

export const confirmPickup = asyncHandler(async (req, res) => {
  const assignment = await deliveryService.confirmPickup(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.assignmentId,
    req.body.pickupNotes
  );
  return sendSuccess(res, { message: 'Pickup confirmed.', data: { assignment } });
});

export const confirmDelivery = asyncHandler(async (req, res) => {
  const assignment = await deliveryService.confirmDelivery(
    req.supabaseAdmin,
    req.user.user_id,
    req.params.assignmentId,
    req.body
  );
  return sendSuccess(res, { message: 'Delivery completed.', data: { assignment } });
});

export const getEarnings = asyncHandler(async (req, res) => {
  const data = await deliveryService.getEarningsReport(
    req.supabaseAdmin,
    req.user.user_id,
    req.query
  );
  return sendSuccess(res, { data });
});
