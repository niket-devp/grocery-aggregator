import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextMemoryRouter } from './NextMemoryRouter';
import TestAppRouter from './TestAppRouter';
import ProfilePanel from '../components/domain/ProfilePanel';
import { apiRequest, clearAccessToken, getAccessToken, setAccessToken } from '../apiService/apiClient';
import { changePasswordApi, forgotPasswordApi, loginApi, logoutApi, signupApi } from '../apiService/authApi';
import { mergeSelectedFiles, uploadFileApi } from '../apiService/uploadApi';
import { uploadShopDocuments } from '../apiService/shopkeeperApi';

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

  it('preserves exact single-word fullname and username on RegisterPage without appending User or random suffix', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 201,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: true,
        data: {
          user: { user_id: 'u-niket', fullname: 'niket', username: 'niket', email: 'niket@example.com' },
        },
      }),
    });

    const view = render(
      <NextMemoryRouter initialEntries={['/register']}>
        <TestAppRouter />
      </NextMemoryRouter>
    );

    await user.type(screen.getByLabelText(/Full Name/), 'niket');
    await user.type(screen.getByLabelText(/Username/), 'niket');
    await user.type(screen.getByLabelText(/Email/), 'niket@example.com');
    await user.type(screen.getByLabelText(/Phone Number/), '9876543210');
    await user.type(screen.getByLabelText(/Password/), 'Secret@123');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
    const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(sentBody.fullname).toBe('niket');
    expect(sentBody.lastName).toBe('');
    expect(sentBody.username).toBe('niket');
    view.unmount();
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

  it('supports object and positional arguments in uploadFileApi and rejects invalid non-Blob files', async () => {
    await expect(uploadFileApi({ folder: 'shops', file: null, role: 'customer' })).rejects.toThrow(
      'Please select a valid image or PDF file to upload.'
    );

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: {
            file: {
              bucket: 'freshcart-uploads',
              path: 'shops/a.png',
              publicUrl: 'https://cdn.example.com/shops/a.png',
              contentType: 'image/png',
              sizeBytes: 4,
            },
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: {
            file: {
              bucket: 'freshcart-uploads',
              path: 'documents/b.pdf',
              publicUrl: 'https://cdn.example.com/documents/b.pdf',
              contentType: 'application/pdf',
              sizeBytes: 5,
            },
          },
        }),
      });

    const pngFile = new File(['abcd'], 'store.png', { type: 'image/png' });
    const pdfFile = new File(['%PDF-'], 'gst.pdf', { type: 'application/pdf' });

    const resObj = await uploadFileApi({ folder: 'shops', file: pngFile, role: 'customer' });
    const resPos = await uploadFileApi(pdfFile, { folder: 'documents', role: 'shopkeeper' });

    expect(resObj.publicUrl).toBe('https://cdn.example.com/shops/a.png');
    expect(resPos.publicUrl).toBe('https://cdn.example.com/documents/b.pdf');
    expect(JSON.parse(fetchSpy.mock.calls[0][1].body)).toMatchObject({
      folder: 'shops',
      fileName: 'store.png',
      contentType: 'image/png',
    });
    expect(JSON.parse(fetchSpy.mock.calls[1][1].body)).toMatchObject({
      folder: 'documents',
      fileName: 'gst.pdf',
      contentType: 'application/pdf',
    });
  });

  it('merges selected files without duplicates and uploads multiple photos and PDFs with distinct documentType keys', async () => {
    const p1 = new File(['p1'], 'front.jpg', { type: 'image/jpeg', lastModified: 100 });
    const p2 = new File(['p2'], 'aisle.png', { type: 'image/png', lastModified: 200 });
    const p1Dup = new File(['p1'], 'front.jpg', { type: 'image/jpeg', lastModified: 100 });
    const d1 = new File(['d1'], 'gst.pdf', { type: 'application/pdf', lastModified: 300 });
    const d2 = new File(['d2'], 'fssai.pdf', { type: 'application/pdf', lastModified: 400 });

    const mergedPhotos = mergeSelectedFiles([p1], [p1Dup, p2]);
    expect(mergedPhotos).toHaveLength(2);
    expect(mergedPhotos.map((f) => f.name)).toEqual(['front.jpg', 'aisle.png']);

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, options) => {
      const parsed = JSON.parse(options.body);
      return {
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: {
            file: {
              bucket: 'freshcart-uploads',
              path: `${parsed.folder}/${parsed.fileName}`,
              publicUrl: `https://cdn.example.com/${parsed.folder}/${parsed.fileName}`,
              contentType: parsed.contentType,
              sizeBytes: 2,
            },
          },
        }),
      };
    });

    const docs = await uploadShopDocuments({
      photoFiles: [p1, p2],
      documentFiles: [d1, d2],
      gstNumber: '27ABCDE1234F1Z5',
      role: 'customer',
    });

    expect(fetchSpy).toHaveBeenCalledTimes(4);
    expect(docs).toEqual([
      {
        documentType: 'shop_photo',
        fileName: 'front.jpg',
        fileUrl: 'https://cdn.example.com/shops/front.jpg',
      },
      {
        documentType: 'shop_photo_2',
        fileName: 'aisle.png',
        fileUrl: 'https://cdn.example.com/shops/aisle.png',
      },
      {
        documentType: 'gst_or_license',
        documentNumber: '27ABCDE1234F1Z5',
        fileName: 'gst.pdf',
        fileUrl: 'https://cdn.example.com/documents/gst.pdf',
      },
      {
        documentType: 'gst_or_license_2',
        documentNumber: '27ABCDE1234F1Z5',
        fileName: 'fssai.pdf',
        fileUrl: 'https://cdn.example.com/documents/fssai.pdf',
      },
    ]);
  });
});
