import * as uploadService from '../services/upload.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const uploadAsset = asyncHandler(async (req, res) => {
  const file = await uploadService.uploadAsset(req.supabaseAdmin, req.user.user_id, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'File uploaded.', data: { file } });
});

export const deleteAsset = asyncHandler(async (req, res) => {
  const result = await uploadService.deleteAsset(req.supabaseAdmin, req.user, req.body.path);
  return sendSuccess(res, { message: 'File removed.', data: result });
});
