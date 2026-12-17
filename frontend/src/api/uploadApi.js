'use client';

import { apiRequest } from './apiClient';

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FileReader is not supported in this environment.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadFileApi({ folder = 'documents', file, role = 'customer' }) {
  const dataUrl = await readFileAsDataUrl(file);
  const res = await apiRequest('/api/uploads', {
    method: 'POST',
    role,
    body: {
      folder,
      fileName: file.name,
      contentType: file.type || 'image/png',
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
