'use client';

import { apiRequest, clearAccessToken, setAccessToken } from './apiClient';

export async function signupApi({
  fullname,
  firstName,
  lastName,
  username,
  email,
  phone,
  address = '',
  pincode,
  password,
  confirmPassword,
}) {
  const res = await apiRequest('/api/auth/signup', {
    method: 'POST',
    body: {
      fullname,
      firstName,
      lastName,
      username,
      email,
      phone,
      address,
      pincode,
      password,
      confirmPassword,
    },
  });
  return res.data;
}

export async function loginApi({ identifier, email, password, role = 'customer', portal = '' }) {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { identifier, email, password, ...(portal ? { portal } : {}) },
  });
  if (res.data?.accessToken) {
    setAccessToken(role, res.data.accessToken);
  }
  return res.data;
}

export async function forgotPasswordApi(email) {
  const res = await apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
  return res.data;
}

export async function logoutApi(role = 'customer') {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST', role });
  } catch {
    // Always clear local session token even if backend call fails
  } finally {
    clearAccessToken(role);
  }
}

export async function getProfileApi(role = 'customer') {
  const res = await apiRequest('/api/auth/profile', { method: 'GET', role });
  return res.data?.profile;
}

export async function updateProfileApi(updates, role = 'customer') {
  const res = await apiRequest('/api/auth/profile', {
    method: 'PATCH',
    role,
    body: updates,
  });
  return res.data?.profile;
}

export async function changePasswordApi({ currentPassword, newPassword }, role = 'customer') {
  const res = await apiRequest('/api/auth/change-password', {
    method: 'POST',
    role,
    body: { currentPassword, newPassword },
  });
  if (res.data?.accessToken) {
    setAccessToken(role, res.data.accessToken);
  }
  return res.data;
}

export async function listNotificationsApi(role = 'customer', unreadOnly = false) {
  const query = unreadOnly ? '?unreadOnly=true' : '';
  const res = await apiRequest(`/api/auth/notifications${query}`, { method: 'GET', role });
  return res.data?.notifications || [];
}

export async function markNotificationReadApi(id, role = 'customer') {
  const res = await apiRequest(`/api/auth/notifications/${id}/read`, {
    method: 'PATCH',
    role,
  });
  return res.data?.notification;
}

export async function deleteNotificationApi(id, role = 'customer') {
  const res = await apiRequest(`/api/auth/notifications/${id}`, {
    method: 'DELETE',
    role,
  });
  return res.data?.notification;
}
