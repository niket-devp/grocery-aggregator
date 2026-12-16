import { Router } from 'express';
import * as uploadController from '../controllers/upload.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  validateUploadDeletePayload,
  validateUploadPayload,
} from '../validators/upload.validator.js';

const router = Router();

router.use(requireAuth);

router.post('/', validateRequest(validateUploadPayload), uploadController.uploadAsset);
router.delete('/', validateRequest(validateUploadDeletePayload), uploadController.deleteAsset);

export default router;
