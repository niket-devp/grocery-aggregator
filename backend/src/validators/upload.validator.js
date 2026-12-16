const ALLOWED_FOLDERS = new Set(['avatars', 'shops', 'products', 'documents']);
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

export function stripDataUriPrefix(raw = '') {
  return String(raw).replace(/^data:[^;]+;base64,/, '').trim();
}

export function validateUploadPayload(body) {
  const folder = String(body.folder || 'documents').trim();
  if (!ALLOWED_FOLDERS.has(folder)) {
    return `folder must be one of: ${Array.from(ALLOWED_FOLDERS).join(', ')}.`;
  }

  const fileName = String(body.fileName || '').trim();
  if (!fileName) {
    return 'fileName is required.';
  }

  const contentType = String(body.contentType || '').trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(contentType)) {
    return `contentType must be one of: ${Array.from(ALLOWED_MIME_TYPES).join(', ')}.`;
  }

  const rawBase64 = stripDataUriPrefix(body.base64Data || '');
  if (!rawBase64) {
    return 'base64Data is required.';
  }

  const sizeBytes = Buffer.byteLength(rawBase64, 'base64');
  if (sizeBytes <= 0 || sizeBytes > MAX_UPLOAD_BYTES) {
    return 'Uploaded file must be between 1 byte and 3 MB.';
  }

  return null;
}

export function validateUploadDeletePayload(body) {
  if (!String(body.path || '').trim()) {
    return 'path is required to delete an uploaded file.';
  }
  return null;
}
