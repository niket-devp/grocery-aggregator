import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextMemoryRouter } from './NextMemoryRouter';
import TestAppRouter from './TestAppRouter';
import { clearAccessToken, setAccessToken } from '../apiService/apiClient';

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => payload,
  };
}

function seedAuthenticatedCustomerSession() {
  window.sessionStorage.setItem(
    'freshcart-customer-auth',
    JSON.stringify({
      isAuthenticated: true,
      customer: {
        id: 'cust-1',
        name: 'Vikram Rider',
        username: 'vikram_user',
        email: 'vikram@freshcart.in',
        phone: '9876543210',
        address: 'Baner Road, Pune',
        defaultPincode: '411001',
        addresses: [],
      },
    })
  );
  setAccessToken('customer', 'cust-jwt-token');
}

function seedAuthenticatedDeliverySession() {
  window.sessionStorage.setItem(
    'freshcart-delivery-state',
    JSON.stringify({
      loggedInPartnerEmail: 'vikram@freshcart.in',
      partnerRequests: [
        {
          id: 'dp-1',
          name: 'Vikram Rider',
          username: 'rider_vikram_1001',
          email: 'vikram@freshcart.in',
          phone: '9876543210',
          city: 'Pune',
          pincode: '411001',
          vehicleType: 'EV Scooter',
          vehicleNumber: 'MH-12-EV-4001',
          licenseNumber: 'MH12-20240011',
          availability: 'available',
          status: 'active',
        },
      ],
      partnerProfile: {
        id: 'dp-1',
        name: 'Vikram Rider',
        username: 'rider_vikram_1001',
        email: 'vikram@freshcart.in',
        phone: '9876543210',
        address: 'Baner Road, Pune',
        city: 'Pune',
        pincode: '411001',
        vehicleType: 'EV Scooter',
        vehicleNumber: 'MH-12-EV-4001',
        licenseNumber: 'MH12-20240011',
        availability: 'available',
        verificationStatus: 'active',
        notificationsEnabled: true,
      },
      pendingRequests: [],
      assignedOrders: [],
      completedOrders: [],
      partnerNotifications: [],
    })
  );
  setAccessToken('delivery_partner', 'dp-jwt-token');
}

function renderDeliveryRoute(path) {
  return render(
    <NextMemoryRouter initialEntries={[path]}>
      <TestAppRouter />
    </NextMemoryRouter>
  );
}

function createMockDeliveryFetch() {
  const state = {
    partner: {
      id: 'dp-1',
      user_id: 'u-dp-1',
      name: 'Vikram Rider',
      phone: '9876543210',
      city: 'Pune',
      pincode: '411001',
      vehicle_type: 'EV Scooter',
      vehicle_number: 'MH-12-EV-4001',
      license_number: 'MH12-20240011',
      availability: 'available',
      status: 'active',
      users: {
        fullname: 'Vikram Rider',
        username: 'rider_vikram_1001',
        email: 'vikram@freshcart.in',
        phone: '9876543210',
        address: 'Baner Road, Pune',
        photo: '',
        notification_status: true,
      },
    },
    assignments: [
      {
        id: 'asg-req-1',
        order_id: 'ord-uuid-10',
        assignment_status: 'pending_acceptance',
        base_fee: 35,
        tip_amount: 10,
        total_payout: 45,
        created_at: '2026-12-18T08:00:00Z',
        orders: {
          id: 'ord-uuid-10',
          order_code: 'ORD-5010',
          status: 'packed',
          total_amount: 240,
          delivery_instructions: 'Ring bell once',
          address_snapshot: {
            full_name: 'Riya Deshmukh',
            phone: '9876511122',
            street: 'Flat 301, Sus Road',
            city: 'Pune',
            pincode: '411001',
          },
          users: { fullname: 'Riya Deshmukh', phone: '9876511122' },
          shops: {
            shop_name: 'Green Valley Mart',
            address: '12 Baner Road',
            phone: '9822001122',
            pincode: '411001',
          },
          payments: [{ payment_method: 'COD', payment_status: 'pending' }],
          order_items: [
            { id: 'oi-10', product_name_snapshot: 'Farm Fresh Milk', unit_snapshot: '1 L', quantity: 2 },
          ],
        },
      },
      {
        id: 'asg-comp-1',
        order_id: 'ord-uuid-9',
        assignment_status: 'completed',
        base_fee: 30,
        tip_amount: 15,
        total_payout: 45,
        created_at: '2026-12-17T09:00:00Z',
        delivered_at: '2026-12-17T09:35:00Z',
        delivery_proof_note: 'Handed directly to customer',
        orders: {
          id: 'ord-uuid-9',
          order_code: 'ORD-5009',
          status: 'delivered',
          total_amount: 180,
          address_snapshot: {
            full_name: 'Nikhil Joshi',
            phone: '9823009988',
            street: 'Aundh Road',
            city: 'Pune',
            pincode: '411007',
          },
          users: { fullname: 'Nikhil Joshi', phone: '9823009988' },
          shops: {
            shop_name: 'Fresh Basket',
            address: 'Baner Main St',
            phone: '9822110022',
            pincode: '411001',
          },
          payments: [{ payment_method: 'UPI', payment_status: 'successful' }],
          order_items: [
            { id: 'oi-9', product_name_snapshot: 'Brown Bread', unit_snapshot: '400 g', quantity: 1 },
          ],
        },
      },
    ],
    notifications: [
      {
        id: 'notif-dp-1',
        type: 'delivery_assignment',
        title: 'New Delivery Request ORD-5010',
        message: 'Pickup from Green Valley Mart.',
        is_read: false,
        created_at: '2026-12-18T08:01:00Z',
      },
    ],
  };

  const calls = [];

  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase();
    const parsedUrl = new URL(String(url), 'http://localhost');
    const path = parsedUrl.pathname;
    const body = options.body ? JSON.parse(options.body) : null;
    calls.push({ method, path, query: parsedUrl.search, body });

    if (path === '/api/auth/login' && method === 'POST') {
      return jsonResponse({
        data: {
          accessToken: 'dp-jwt-token',
          user: {
            user_id: 'u-dp-1',
            fullname: 'Vikram Rider',
            username: 'rider_vikram_1001',
            email: 'vikram@freshcart.in',
            phone: '9876543210',
            address: 'Baner Road, Pune',
            role: 'delivery_partner',
            notification_status: true,
          },
        },
      });
    }

    if (path === '/api/auth/notifications' && method === 'GET') {
      return jsonResponse({ data: { notifications: state.notifications } });
    }

    if (path === '/api/auth/profile' && method === 'PATCH') {
      state.partner.users = {
        ...state.partner.users,
        ...(body.fullname !== undefined ? { fullname: body.fullname } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.address !== undefined ? { address: body.address } : {}),
      };
      return jsonResponse({ data: { profile: state.partner.users } });
    }

    if (path === '/api/auth/change-password' && method === 'POST') {
      return jsonResponse({
        data: { accessToken: 'dp-jwt-refreshed' },
        message: 'Password updated',
      });
    }

    if (path === '/api/uploads' && method === 'POST') {
      return jsonResponse({
        data: { file: { path: 'documents/lic.pdf', publicUrl: 'https://cdn.example.com/lic.pdf' } },
      }, 201);
    }

    if (path === '/api/delivery/register' && method === 'POST') {
      return jsonResponse({
        data: {
          deliveryPartner: {
            id: 'dp-new-1',
            name: body.name,
            phone: body.phone,
            city: body.city,
            pincode: body.pincode,
            vehicle_type: body.vehicleType,
            vehicle_number: body.vehicleNumber,
            license_number: body.licenseNumber,
            status: 'pending',
          },
        },
      }, 201);
    }

    if (path === '/api/delivery/profile' && method === 'GET') {
      return jsonResponse({ data: { deliveryPartner: state.partner } });
    }

    if (path === '/api/delivery/profile' && method === 'PATCH') {
      state.partner = {
        ...state.partner,
        ...(body.availability !== undefined ? { availability: body.availability } : {}),
        ...(body.city !== undefined ? { city: body.city } : {}),
        ...(body.vehicleType !== undefined ? { vehicle_type: body.vehicleType } : {}),
        ...(body.vehicleNumber !== undefined ? { vehicle_number: body.vehicleNumber } : {}),
        ...(body.licenseNumber !== undefined ? { license_number: body.licenseNumber } : {}),
      };
      return jsonResponse({ data: { deliveryPartner: state.partner } });
    }

    if (path === '/api/delivery/assignments' && method === 'GET') {
      return jsonResponse({ data: { assignments: state.assignments } });
    }

    if (path.endsWith('/respond') && method === 'POST') {
      const asgId = path.split('/')[4];
      const nextStatus = body.action === 'accept' ? 'assigned' : 'rejected';
      state.assignments = state.assignments.map((a) =>
        a.id === asgId ? { ...a, assignment_status: nextStatus } : a
      );
      const updated = state.assignments.find((a) => a.id === asgId);
      return jsonResponse({ data: { assignment: updated } });
    }

    if (path.endsWith('/pickup') && method === 'POST') {
      const asgId = path.split('/')[4];
      state.assignments = state.assignments.map((a) =>
        a.id === asgId
          ? { ...a, assignment_status: 'out_for_delivery', pickup_notes: body.pickupNotes || '' }
          : a
      );
      const updated = state.assignments.find((a) => a.id === asgId);
      return jsonResponse({ data: { assignment: updated } });
    }

    if (path.endsWith('/deliver') && method === 'POST') {
      const asgId = path.split('/')[4];
      const target = state.assignments.find((a) => a.id === asgId);
      if (target?.orders?.payments?.[0]?.payment_method === 'COD' && !body.codCollected) {
        return jsonResponse(
          { error: { code: 'COD_CONFIRMATION_REQUIRED', message: 'Confirm Cash on Delivery collection first.' } },
          422
        );
      }
      state.assignments = state.assignments.map((a) =>
        a.id === asgId
          ? {
              ...a,
              assignment_status: 'completed',
              delivery_proof_note: body.deliveryProofNote || '',
              delivered_at: '2026-12-18T10:20:00Z',
            }
          : a
      );
      const updated = state.assignments.find((a) => a.id === asgId);
      return jsonResponse({ data: { assignment: updated } });
    }

    if (path === '/api/delivery/earnings' && method === 'GET') {
      const from = parsedUrl.searchParams.get('from') || '';
      const to = parsedUrl.searchParams.get('to') || '';
      const completed = state.assignments.filter((a) => a.assignment_status === 'completed');
      const filtered = completed.filter((a) => {
        const day = (a.delivered_at || a.created_at).slice(0, 10);
        if (from && day < from) return false;
        if (to && day > to) return false;
        return true;
      });
      return jsonResponse({
        data: {
          completedCount: filtered.length,
          totalEarnings: filtered.reduce((s, a) => s + Number(a.total_payout || 0), 0),
          totalTips: filtered.reduce((s, a) => s + Number(a.tip_amount || 0), 0),
          deliveries: filtered,
        },
      });
    }

    return jsonResponse({ data: {} });
  });

  return { fetchMock, calls, state };
}

afterEach(() => {
  clearAccessToken('customer');
  clearAccessToken('delivery_partner');
});

describe('Module 4 Delivery Partner API Integration', () => {
  it('submits delivery registration with KYC fields to POST /api/delivery/register when signed in', async () => {
    seedAuthenticatedCustomerSession();
    const { calls } = createMockDeliveryFetch();
    const user = userEvent.setup();

    renderDeliveryRoute('/delivery/register');

    await user.type(screen.getByLabelText(/Full Name/i), 'Neha Rider');
    await user.type(screen.getByLabelText(/Mobile Number/i), '9876543210');
    await user.type(screen.getByLabelText(/^Email/i), 'neha@rider.in');
    await user.type(screen.getByLabelText(/Residential Address/i), 'Lane 4, Baner');
    await user.type(screen.getByLabelText(/^City/i), 'Pune');
    await user.type(screen.getByLabelText(/^Pincode/i), '411001');
    await user.type(screen.getByLabelText(/Vehicle Number/i), 'MH-12-XY-9090');
    await user.type(screen.getByLabelText(/Driving License Number/i), 'MH12-20230099881');

    await user.click(screen.getByRole('button', { name: /Submit Details/i }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path === '/api/delivery/register' &&
            c.body.city === 'Pune' &&
            c.body.pincode === '411001'
        )
      ).toBe(true);
    });

    await waitFor(() => {
      expect(screen.getByText('Delivery Partner Request Submitted')).toBeInTheDocument();
    });
  });

  it('logs in via /delivery/login, hydrates dashboard & notifications, and toggles availability via PATCH /api/delivery/profile', async () => {
    const { calls } = createMockDeliveryFetch();
    const user = userEvent.setup();

    renderDeliveryRoute('/delivery/login');

    await user.type(screen.getByLabelText(/Delivery Partner Username or Email/i), 'rider_vikram_1001');
    await user.type(screen.getByLabelText(/Password/i), 'Rider@1001');
    await user.click(screen.getByRole('button', { name: /Sign In to Delivery Panel/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Delivery Overview/i })).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(calls.some((c) => c.method === 'GET' && c.path === '/api/delivery/profile')).toBe(true);
      expect(calls.some((c) => c.method === 'GET' && c.path === '/api/delivery/assignments')).toBe(true);
    });

    await waitFor(() => {
      expect(screen.getByText('ORD-5010')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Go Offline/i }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.path === '/api/delivery/profile' &&
            c.body.availability === 'offline'
        )
      ).toBe(true);
    });
  });

  it('accepts pending delivery request, confirms pickup, enforces COD checkbox, and completes delivery', async () => {
    seedAuthenticatedDeliverySession();
    const { calls } = createMockDeliveryFetch();
    const user = userEvent.setup();

    const ordersView = renderDeliveryRoute('/delivery/orders');

    await waitFor(() => {
      expect(screen.getByText('ORD-5010')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Accept Request/i }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path === '/api/delivery/assignments/asg-req-1/respond' &&
            c.body.action === 'accept'
        )
      ).toBe(true);
    });

    ordersView.unmount();

    // Pickup confirmation
    const pickupView = renderDeliveryRoute('/delivery/pickup/ORD-5010');
    await waitFor(() => {
      expect(screen.getByText(/Pickup from Green Valley Mart/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/Checked all/i));
    await user.click(screen.getByText(/Sealed parcel/i));
    await user.click(screen.getByRole('button', { name: /Confirm Order Pickup/i }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path === '/api/delivery/assignments/asg-req-1/pickup'
        )
      ).toBe(true);
    });

    pickupView.unmount();

    // Delivery confirmation with COD collection required
    renderDeliveryRoute('/delivery/complete/ORD-5010');
    await waitFor(() => {
      expect(screen.getByText(/Deliver to Riya Deshmukh/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Confirm Delivery & Complete Order/i }));
    await waitFor(() => {
      expect(screen.getByText(/Confirm Cash on Delivery collection of ₹240/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/Collected Cash on Delivery/i));
    await user.click(screen.getByRole('button', { name: /Confirm Delivery & Complete Order/i }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path === '/api/delivery/assignments/asg-req-1/deliver' &&
            c.body.codCollected === true
        )
      ).toBe(true);
    });

    await waitFor(() => {
      expect(screen.getByText(/Order ORD-5010 Delivered!/i)).toBeInTheDocument();
    });
  });

  it('filters earnings dashboard via GET /api/delivery/earnings and updates partner profile', async () => {
    seedAuthenticatedDeliverySession();
    const { calls } = createMockDeliveryFetch();
    const user = userEvent.setup();

    const earningsView = renderDeliveryRoute('/delivery/earnings');
    await waitFor(() => {
      expect(screen.getAllByText('ORD-5009').length).toBeGreaterThanOrEqual(1);
    });

    await user.type(screen.getByLabelText(/From Date/i), '2026-12-17');
    await user.type(screen.getByLabelText(/To Date/i), '2026-12-18');
    await user.click(screen.getByRole('button', { name: /Apply Filter/i }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'GET' &&
            c.path === '/api/delivery/earnings' &&
            c.query.includes('from=2026-12-17')
        )
      ).toBe(true);
    });

    earningsView.unmount();

    renderDeliveryRoute('/delivery/profile');
    await waitFor(() => {
      expect(screen.getByText(/Recent Partner Notifications/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    await user.selectOptions(screen.getByLabelText('Availability'), 'offline');
    await user.click(screen.getByRole('button', { name: 'Save Profile' }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.path === '/api/delivery/profile' &&
            c.body.availability === 'offline'
        )
      ).toBe(true);
    });
  });
});
