import AppError from '../utils/AppError.js';
import { stripDataUriPrefix } from '../validators/upload.validator.js';

const STORAGE_BUCKET = 'freshcart-uploads';

async function ensureStorageBucket(supabaseAdmin) {
  const { data: bucket } = await supabaseAdmin.storage.getBucket(STORAGE_BUCKET);
  if (bucket) return;

  const { error } = await supabaseAdmin.storage.createBucket(STORAGE_BUCKET, {
    public: true,
    fileSizeLimit: 3 * 1024 * 1024,
  });

  if (error && !String(error.message || '').toLowerCase().includes('already exists')) {
    throw new AppError(error.message || 'Unable to initialize storage bucket.', 500, 'STORAGE_ERROR');
  }
}

function sanitizeFileName(rawName) {
  return String(rawName || 'upload.bin')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 120);
}

export async function uploadAsset(supabaseAdmin, userId, payload) {
  await ensureStorageBucket(supabaseAdmin);

  const folder = String(payload.folder || 'documents').trim();
  const safeName = sanitizeFileName(payload.fileName);
  const contentType = String(payload.contentType).trim().toLowerCase();
  const buffer = Buffer.from(stripDataUriPrefix(payload.base64Data), 'base64');
  const storagePath = `${folder}/${userId}/${Date.now()}-${safeName}`;

  const { error } = await supabaseAdmin.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, buffer, { contentType, upsert: false });

  if (error) {
    throw new AppError(error.message || 'Failed to upload asset.', 500, 'UPLOAD_FAILED');
  }

  const { data: urlData } = supabaseAdmin.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);

  return {
    bucket: STORAGE_BUCKET,
    path: storagePath,
    publicUrl: urlData?.publicUrl || '',
    contentType,
    sizeBytes: buffer.length,
  };
}

export async function deleteAsset(supabaseAdmin, user, storagePath) {
  const cleanPath = String(storagePath || '').trim();
  const segments = cleanPath.split('/');
  const ownerId = segments[1] || '';

  if (user.role !== 'admin' && ownerId !== user.user_id) {
    throw new AppError('You can only delete files you uploaded.', 403, 'FORBIDDEN');
  }

  const { error } = await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([cleanPath]);
  if (error) {
    throw new AppError(error.message || 'Failed to delete uploaded asset.', 500, 'DELETE_FAILED');
  }

  return { deleted: true, path: cleanPath };
}
