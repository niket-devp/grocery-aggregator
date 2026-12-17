import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const signup = asyncHandler(async (req, res) => {
  const data = await authService.signup(req.supabaseAdmin, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Account created.', data });
});

export const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.supabaseAdmin, req.body);
  return sendSuccess(res, { message: 'Signed in successfully.', data });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.forgotPassword(req.body.email);
  return sendSuccess(res, { message: 'Password reset link requested.', data });
});

export const logout = asyncHandler(async (_req, res) => {
  return sendSuccess(res, { message: 'Logged out.', data: { loggedOut: true } });
});

export const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, { data: { profile: req.user } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await authService.updateProfile(req.supabaseAdmin, req.user.user_id, req.body);
  return sendSuccess(res, { message: 'Profile updated.', data: { profile } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const data = await authService.changePassword(req.supabaseAdmin, req.user.user_id, {
    email: req.user.email,
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
  });
  return sendSuccess(res, { message: 'Password updated.', data });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const unreadOnly = req.query.unreadOnly === 'true';
  const notifications = await authService.getNotifications(
    req.supabaseAdmin,
    req.user.user_id,
    unreadOnly
  );
  return sendSuccess(res, { data: { notifications } });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await authService.readNotification(
    req.supabaseAdmin,
    req.params.id,
    req.user.user_id
  );
  return sendSuccess(res, { data: { notification } });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await authService.removeNotification(
    req.supabaseAdmin,
    req.params.id,
    req.user.user_id
  );
  return sendSuccess(res, { message: 'Notification deleted.', data: { notification } });
});
