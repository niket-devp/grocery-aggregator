'use client';

import { apiRequest } from './apiClient';

function inferContentType(file) {
  if (file?.type) return file.type;
  const lower = String(file?.name || '').toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/png';
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FileReader is not supported in this environment.'));
      return;
    }
    if (!file || (typeof Blob !== 'undefined' && !(file instanceof Blob))) {
      reject(new Error('Please select a valid image or PDF file to upload.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadFileApi(arg1, arg2 = {}) {
  const isOptionsObject =
    arg1 &&
    typeof arg1 === 'object' &&
    'file' in arg1 &&
    (typeof Blob === 'undefined' || !(arg1 instanceof Blob));

  const file = isOptionsObject ? arg1.file : arg1;
  const folder = (isOptionsObject ? arg1.folder : arg2?.folder) || 'documents';
  const role = (isOptionsObject ? arg1.role : arg2?.role) || 'customer';

  const dataUrl = await readFileAsDataUrl(file);
  const res = await apiRequest('/api/uploads', {
    method: 'POST',
    role,
    body: {
      folder,
      fileName: file.name || 'upload.bin',
      contentType: inferContentType(file),
      base64Data: dataUrl,
    },
  });
  return res.data?.file;
}

export async function deleteUploadedFileApi(path, role = 'customer') {
  const res = await apiRequest('/api/uploads', {
    method: 'DELETE',
    role,
    body: { path },
  });
  return res.data;
}

export function mergeSelectedFiles(existingFiles = [], fileList) {
  const incoming = Array.from(fileList || []).filter(Boolean);
  if (incoming.length === 0) return existingFiles;
  const seen = new Set(existingFiles.map((f) => `${f.name}:${f.size}:${f.lastModified}`));
  const merged = [...existingFiles];
  for (const file of incoming) {
    const key = `${file.name}:${file.size}:${file.lastModified}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(file);
    }
  }
  return merged;
}
