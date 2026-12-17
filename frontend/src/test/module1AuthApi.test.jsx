import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextMemoryRouter } from './NextMemoryRouter';
import TestAppRouter from './TestAppRouter';
import ProfilePanel from '../components/domain/ProfilePanel';
import { apiRequest, clearAccessToken, getAccessToken, setAccessToken } from '../api/apiClient';
import { changePasswordApi, forgotPasswordApi, loginApi, logoutApi, signupApi } from '../api/authApi';

describe('Module 1: Core API Client, Auth & Upload Integration', () => {
  it('stores and forwards role-scoped Bearer tokens and parses standardized API errors', async () => {
    setAccessToken('customer', 'jwt-token-123');
    expect(getAccessToken('customer')).toBe('jwt-token-123');

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ success: true, data: { profile: { fullname: 'Aarav' } } }),
    });

    const payload = await apiRequest('/api/auth/profile', { role: 'customer' });
    expect(payload.data.profile.fullname).toBe('Aarav');
    expect(fetchSpy.mock.calls[0][1].headers.Authorization).toBe('Bearer jwt-token-123');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid login credentials.' },
      }),
    });

    await expect(apiRequest('/api/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      isNetworkUnavailable: false,
    });

    clearAccessToken('customer');
    expect(getAccessToken('customer')).toBe('');
  });

  it('calls signup, login, forgot-password, and logout endpoints cleanly', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: { user: { user_id: 'u-1', email: 'a@b.in' } } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: { accessToken: 'live-jwt-abc', user: { user_id: 'u-1', role: 'customer' } },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: { sent: true } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: { loggedOut: true } }),
      });

    await signupApi({
      firstName: 'Aarav',
      lastName: 'Shah',
      username: 'aarav_s',
      email: 'a@b.in',
      phone: '9876543210',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    });
    await loginApi({ identifier: 'aarav_s', password: 'Password@123', role: 'customer' });
    expect(getAccessToken('customer')).toBe('live-jwt-abc');

    await forgotPasswordApi('a@b.in');
    await logoutApi('customer');
    expect(getAccessToken('customer')).toBe('');
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });

  it('displays backend 401 error on LoginPage and navigates when backend login succeeds', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: false,
          error: { code: 'INVALID_CREDENTIALS', message: 'Invalid login credentials.' },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: {
            accessToken: 'customer-jwt-999',
            user: {
              user_id: 'cust-9',
              fullname: 'Riya Kapoor',
              username: 'riya_k',
              email: 'riya@freshcart.in',
              phone: '9876500099',
              role: 'customer',
            },
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: { notifications: [] } }),
      });

    render(
      <NextMemoryRouter initialEntries={['/login']}>
        <TestAppRouter />
      </NextMemoryRouter>
    );

    await user.type(screen.getByLabelText('Email'), 'riya@freshcart.in');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('Invalid login credentials.')).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'correctpass');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Fresh Groceries Delivered Fast' })).toBeInTheDocument();
    });
    expect(getAccessToken('customer')).toBe('customer-jwt-999');
  });

  it('sends currentPassword to change-password API, rejects wrong current password, and refreshes token on success', async () => {
    const user = userEvent.setup();
    setAccessToken('customer', 'old-jwt');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: false,
          error: { code: 'INVALID_CURRENT_PASSWORD', message: 'Current password is incorrect.' },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: { updated: true, accessToken: 'refreshed-jwt-456' },
        }),
      });

    render(
      <NextMemoryRouter>
        <ProfilePanel
          profile={{
            name: 'Aarav',
            username: 'aarav',
            email: 'a@b.in',
            phone: '9876543210',
            address: 'MG Road',
          }}
          isAuthenticated
          onChangePassword={(creds) => changePasswordApi(creds, 'customer')}
        />
      </NextMemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Change password' }));
    await user.type(screen.getByLabelText('Current Password'), 'wrongpass');
    await user.type(screen.getByLabelText('New Password'), 'newpass123');
    await user.type(screen.getByLabelText('Confirm New Password'), 'newpass123');
    await user.click(screen.getByRole('button', { name: 'Update Password' }));

    expect(await screen.findByText('Current password is incorrect.')).toBeInTheDocument();
    expect(JSON.parse(fetchSpy.mock.calls[0][1].body)).toEqual({
      currentPassword: 'wrongpass',
      newPassword: 'newpass123',
    });

    await user.clear(screen.getByLabelText('Current Password'));
    await user.type(screen.getByLabelText('Current Password'), 'rightpass');
    await user.click(screen.getByRole('button', { name: 'Update Password' }));

    expect(await screen.findByText('Password updated successfully.')).toBeInTheDocument();
    expect(getAccessToken('customer')).toBe('refreshed-jwt-456');
  });
});
