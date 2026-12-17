'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createAdminDeliveryPartnerApi,
  deleteAdminDeliveryPartnerApi,
  getAdminDeliveryPartnersApi,
  updateAdminDeliveryPartnerApi,
  updateAdminDeliveryPartnerStatusApi,
} from '../api/adminApi';
import { clearAccessToken, getAccessToken } from '../api/apiClient';
import { loginApi, logoutApi } from '../api/authApi';

const EMPTY_PARTNER_PROFILE = {
  id: '',
  name: '',
  username: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  vehicleType: '',
  vehicleNumber: '',
  licenseNumber: '',
  availability: 'available',
  verificationStatus: 'pending',
  notificationsEnabled: true,
};

const DeliveryContext = createContext(null);

const DELIVERY_STATE_KEY = 'freshcart-delivery-state';

function buildPartnerCredentials(item) {
  const base =
    (item.name || 'rider')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 10) || 'rider';
  const suffix = String(item.id).replace(/[^a-z0-9]/gi, '').slice(-4) || '1001';
  return {
    username: item.username || `rider_${base}_${suffix}`,
    generatedPassword: item.generatedPassword || `Rider@${suffix}`,
  };
}

function getDefaultDeliveryState() {
  return {
    partnerProfile: EMPTY_PARTNER_PROFILE,
    partnerRequests: [],
    submittedRequestId: null,
    loggedInPartnerEmail: '',
    partnerNotifications: [],
    assignedOrders: [],
    completedOrders: [],
  };
}

function loadDeliveryState() {
  const fallback = getDefaultDeliveryState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage?.getItem(DELIVERY_STATE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      partnerProfile: parsed.partnerProfile || EMPTY_PARTNER_PROFILE,
      partnerRequests: Array.isArray(parsed.partnerRequests) ? parsed.partnerRequests : [],
      submittedRequestId: parsed.submittedRequestId || null,
      loggedInPartnerEmail: parsed.loggedInPartnerEmail || '',
      partnerNotifications: Array.isArray(parsed.partnerNotifications)
        ? parsed.partnerNotifications
        : [],
      assignedOrders: Array.isArray(parsed.assignedOrders) ? parsed.assignedOrders : [],
      completedOrders: Array.isArray(parsed.completedOrders) ? parsed.completedOrders : [],
    };
  } catch {
    return fallback;
  }
}

export function DeliveryProvider({ children }) {
  const [state, setState] = useState(getDefaultDeliveryState);
  const [deliveryHydrated, setDeliveryHydrated] = useState(false);

  useEffect(() => {
    setState(loadDeliveryState());
    setDeliveryHydrated(true);
  }, []);

  const persistState = (nextState) => {
    setState(nextState);
    try {
      window.sessionStorage?.setItem(DELIVERY_STATE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage errors
    }
  };

  const [adminPartnersLoading, setAdminPartnersLoading] = useState(false);

  const refreshAdminDeliveryPartners = useCallback(async (statusFilter = '') => {
    if (!getAccessToken('admin')) return { ok: true, mode: 'mock' };
    setAdminPartnersLoading(true);
    try {
      const deliveryPartners = await getAdminDeliveryPartnersApi(statusFilter);
      setState((prev) => {
        const nextState = { ...prev, partnerRequests: deliveryPartners };
        try {
          window.sessionStorage?.setItem(DELIVERY_STATE_KEY, JSON.stringify(nextState));
        } catch {
          // Ignore storage errors
        }
        return nextState;
      });
      return { ok: true, mode: 'backend', deliveryPartners };
    } catch (err) {
      if (err?.isNetworkUnavailable) return { ok: true, mode: 'mock' };
      return { ok: false, error: err?.message || 'Failed to load delivery partners.' };
    } finally {
      setAdminPartnersLoading(false);
    }
  }, []);

  const applyApprovalWithNotification = (requests, notifications, id, updates = {}) => {
    let generatedNotification = null;

    const nextRequests = requests.map((item) => {
      if (item.id !== id) return item;
      const nextStatus = updates.status ?? 'active';
      const becameActive = nextStatus === 'active' && item.status !== 'active';

      if (!becameActive) {
        return { ...item, ...updates, status: nextStatus };
      }

      const creds = buildPartnerCredentials(item);
      const updated = {
        ...item,
        ...updates,
        status: 'active',
        username: creds.username,
        generatedPassword: creds.generatedPassword,
      };

      generatedNotification = {
        id: `dp-notif-${Date.now()}-${id}`,
        type: 'delivery_approval',
        recipientEmail: (item.submittedByEmail || item.email || '').toLowerCase(),
        partnerId: item.id,
        partnerName: updated.name,
        username: creds.username,
        password: creds.generatedPassword,
        title: `Delivery Partner Approved — ${updated.name}`,
        message: `Your delivery partner request has been approved by Admin. Sign in at /delivery/login using Username: ${creds.username} and Password: ${creds.generatedPassword}.`,
        createdAt: new Date().toISOString().slice(0, 10),
        read: false,
      };

      return updated;
    });

    const nextNotifications = generatedNotification
      ? [generatedNotification, ...notifications]
      : notifications;

    return { nextRequests, nextNotifications };
  };

  const submitDeliveryRequest = ({
    name,
    phone,
    email,
    submittedByEmail = '',
    address,
    city,
    pincode,
    vehicleType,
    vehicleNumber,
    licenseNumber,
    photoName = '',
    documentName = '',
  }) => {
    const id = `dreq-${Date.now()}`;
    const normalizedEmail = email.trim().toLowerCase();
    const cleanCity = `${city.trim()}${pincode ? ` (${pincode.trim()})` : ''}`;
    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

    const newEntry = {
      id,
      name: name.trim(),
      phone: cleanPhone,
      email: normalizedEmail,
      submittedByEmail: (submittedByEmail || normalizedEmail).trim().toLowerCase(),
      address: (address || '').trim(),
      city: cleanCity,
      pincode: (pincode || '').trim(),
      vehicleType,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      licenseNumber: licenseNumber.trim().toUpperCase(),
      photoName,
      documentName,
      status: 'pending',
    };

    persistState({
      ...state,
      partnerRequests: [newEntry, ...state.partnerRequests],
      submittedRequestId: id,
    });
    return newEntry;
  };

  const approvePartnerRequest = async (id) => {
    if (getAccessToken('admin')) {
      try {
        const updated = await updateAdminDeliveryPartnerStatusApi(id, 'active');
        persistState({
          ...state,
          partnerRequests: state.partnerRequests.map((item) =>
            item.id === id ? updated : item
          ),
        });
        return { ok: true, partner: updated };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not approve delivery partner.' };
        }
      }
    }

    const { nextRequests, nextNotifications } = applyApprovalWithNotification(
      state.partnerRequests,
      state.partnerNotifications,
      id,
      { status: 'active' }
    );
    persistState({
      ...state,
      partnerRequests: nextRequests,
      partnerNotifications: nextNotifications,
    });
    return { ok: true };
  };

  const updatePartnerRequest = async (id, updates) => {
    if (getAccessToken('admin')) {
      try {
        const isStatusOnly =
          Object.keys(updates).length === 1 && updates.status !== undefined;
        const updated = isStatusOnly
          ? await updateAdminDeliveryPartnerStatusApi(id, updates.status)
          : await updateAdminDeliveryPartnerApi(id, {
              name: updates.name,
              phone: updates.phone,
              city: updates.city,
              pincode: updates.pincode,
              vehicleType: updates.vehicleType,
              vehicleNumber: updates.vehicleNumber,
              licenseNumber: updates.licenseNumber,
              status: updates.status,
            });
        persistState({
          ...state,
          partnerRequests: state.partnerRequests.map((item) =>
            item.id === id ? updated : item
          ),
        });
        return { ok: true, partner: updated };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update delivery partner.' };
        }
      }
    }

    const { nextRequests, nextNotifications } = applyApprovalWithNotification(
      state.partnerRequests,
      state.partnerNotifications,
      id,
      updates
    );
    persistState({
      ...state,
      partnerRequests: nextRequests,
      partnerNotifications: nextNotifications,
    });
    return { ok: true };
  };

  const addPartnerDirect = async ({
    name,
    email = '',
    phone = '',
    city,
    pincode = '',
    vehicleType = 'EV Scooter',
    vehicleNumber = '',
    licenseNumber = '',
    status = 'active',
  }) => {
    if (getAccessToken('admin')) {
      try {
        const { deliveryPartner, tempPassword } = await createAdminDeliveryPartnerApi({
          name: name.trim(),
          email: email.trim(),
          phone,
          city: city.trim(),
          pincode: pincode.trim(),
          vehicleType,
          vehicleNumber: vehicleNumber.trim(),
          licenseNumber: licenseNumber.trim(),
          status,
        });
        persistState({
          ...state,
          partnerRequests: [deliveryPartner, ...state.partnerRequests],
        });
        return { ok: true, partner: deliveryPartner, tempPassword };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not add delivery partner.' };
        }
      }
    }

    const entry = {
      id: `dp-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: String(phone).replace(/\D/g, '').slice(-10),
      city: city.trim(),
      pincode: pincode.trim(),
      vehicleType,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      licenseNumber: licenseNumber.trim().toUpperCase(),
      status: status || 'active',
    };
    persistState({
      ...state,
      partnerRequests: [entry, ...state.partnerRequests],
    });
    return { ok: true, partner: entry };
  };

  const removePartnerRequest = async (id) => {
    if (getAccessToken('admin')) {
      try {
        await deleteAdminDeliveryPartnerApi(id);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not remove delivery partner.' };
        }
      }
    }

    persistState({
      ...state,
      partnerRequests: state.partnerRequests.filter((item) => item.id !== id),
      submittedRequestId:
        state.submittedRequestId === id ? null : state.submittedRequestId,
    });
    return { ok: true };
  };

  const markPartnerNotificationRead = (notifId) => {
    persistState({
      ...state,
      partnerNotifications: state.partnerNotifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n
      ),
    });
  };

  const dismissPartnerNotification = (notifId) => {
    persistState({
      ...state,
      partnerNotifications: state.partnerNotifications.filter((n) => n.id !== notifId),
    });
  };

  const loginDeliveryPartner = ({ identifier, email, password = '' }) => {
    const rawId = (identifier || email || '').trim().toLowerCase();
    const matched = state.partnerRequests.find(
      (item) =>
        (item.username && item.username.toLowerCase() === rawId) ||
        (item.email && item.email.toLowerCase() === rawId)
    );

    if (matched && matched.generatedPassword && password !== matched.generatedPassword) {
      return { ok: false, reason: 'invalid_password', partner: matched };
    }

    const identityKey = matched ? matched.email || matched.username : rawId;
    const nextProfile = matched
      ? {
          ...state.partnerProfile,
          name: matched.name || state.partnerProfile.name,
          username: matched.username || state.partnerProfile.username,
          email: matched.email || state.partnerProfile.email,
          phone: matched.phone || state.partnerProfile.phone,
          address: matched.address || state.partnerProfile.address,
          city: matched.city || state.partnerProfile.city,
          vehicleType: matched.vehicleType || state.partnerProfile.vehicleType,
          vehicleNumber: matched.vehicleNumber || state.partnerProfile.vehicleNumber,
          licenseNumber: matched.licenseNumber || state.partnerProfile.licenseNumber,
        }
      : state.partnerProfile;

    persistState({
      ...state,
      loggedInPartnerEmail: identityKey,
      partnerProfile: nextProfile,
    });

    if (matched && matched.status === 'active') {
      return { ok: true, partner: matched };
    }
    return {
      ok: false,
      reason: matched?.status || 'unregistered',
      partner: matched || null,
    };
  };

  const loginDeliveryPartnerWithBackend = async ({ identifier, email, password = '' }) => {
    const rawId = (identifier || email || '').trim();
    try {
      const data = await loginApi({ identifier: rawId, password, role: 'delivery_partner' });
      const user = data?.user;
      if (user?.role === 'delivery_partner') {
        const cleanEmail = (user.email || rawId).toLowerCase();
        const exists = state.partnerRequests.some(
          (item) => item.email?.toLowerCase() === cleanEmail || item.username?.toLowerCase() === user.username?.toLowerCase()
        );
        const nextRequests = exists
          ? state.partnerRequests.map((item) =>
              item.email?.toLowerCase() === cleanEmail ? { ...item, status: 'active' } : item
            )
          : [
              {
                id: user.user_id,
                name: user.fullname,
                email: cleanEmail,
                username: user.username,
                phone: user.phone,
                status: 'active',
              },
              ...state.partnerRequests,
            ];
        persistState({
          ...state,
          partnerRequests: nextRequests,
          loggedInPartnerEmail: cleanEmail,
          partnerProfile: {
            ...state.partnerProfile,
            name: user.fullname || state.partnerProfile.name,
            username: user.username || state.partnerProfile.username,
            email: cleanEmail,
            phone: user.phone || state.partnerProfile.phone,
            address: user.address || state.partnerProfile.address,
            photoUrl: user.photo || state.partnerProfile.photoUrl,
          },
        });
        return { ok: true, mode: 'backend', partner: { email: cleanEmail, status: 'active' } };
      }
      clearAccessToken('delivery_partner');
      persistState({ ...state, loggedInPartnerEmail: (user?.email || rawId).toLowerCase() });
      return { ok: false, mode: 'backend', reason: 'pending', partner: null };
    } catch (err) {
      if (err?.isNetworkUnavailable) {
        return loginDeliveryPartner({ identifier, email, password });
      }
      return { ok: false, reason: 'invalid_password', error: err.message };
    }
  };

  const logoutDeliveryPartner = () => {
    if (getAccessToken('delivery_partner')) {
      logoutApi('delivery_partner');
    }
    persistState({
      ...state,
      loggedInPartnerEmail: '',
    });
  };

  const updatePartnerProfile = (updates) => {
    const currentEmail = (state.loggedInPartnerEmail || state.partnerProfile.email || '').toLowerCase();
    persistState({
      ...state,
      partnerProfile: {
        ...state.partnerProfile,
        ...updates,
      },
      partnerRequests: state.partnerRequests.map((item) =>
        item.email?.toLowerCase() === currentEmail ||
        item.username?.toLowerCase() === currentEmail
          ? {
              ...item,
              name: updates.name ?? item.name,
              username: updates.username ?? item.username,
              email: updates.email ?? item.email,
              phone: updates.phone ?? item.phone,
              address: updates.address ?? item.address,
              city: updates.city ?? item.city,
              vehicleType: updates.vehicleType ?? item.vehicleType,
              vehicleNumber: updates.vehicleNumber ?? item.vehicleNumber,
              licenseNumber: updates.licenseNumber ?? item.licenseNumber,
            }
          : item
      ),
    });
  };

  const confirmOrderPickup = (orderId, pickupNotes = '') => {
    const target = state.assignedOrders.find((o) => o.id === orderId);
    if (!target) {
      return { ok: false, error: 'Order not found in assigned queue.' };
    }
    if (target.status === 'picked_up' || target.status === 'out_for_delivery') {
      return { ok: false, error: `Order ${orderId} pickup is already confirmed.` };
    }

    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    persistState({
      ...state,
      assignedOrders: state.assignedOrders.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: 'picked_up',
              pickedUpAt: timeLabel,
              pickupNotes: pickupNotes.trim(),
            }
          : order
      ),
    });

    return { ok: true, status: 'picked_up' };
  };

  const updateAssignedOrderStatus = (orderId, nextStatus) => {
    const target = state.assignedOrders.find((o) => o.id === orderId);
    if (!target) {
      return { ok: false, error: 'Assigned order not found.' };
    }

    persistState({
      ...state,
      assignedOrders: state.assignedOrders.map((order) =>
        order.id === orderId ? { ...order, status: nextStatus } : order
      ),
    });
    return { ok: true, status: nextStatus };
  };

  const confirmOrderDelivery = (orderId, { proofNote = '', codCollected = true } = {}) => {
    const target = state.assignedOrders.find((o) => o.id === orderId);
    if (!target) {
      return { ok: false, error: 'Order not found in assigned deliveries.' };
    }
    if (target.codAmount > 0 && !codCollected) {
      return {
        ok: false,
        error: `Confirm Cash on Delivery collection of ₹${target.codAmount} first.`,
      };
    }

    const deliveredTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const date = new Date().toISOString().slice(0, 10);
    const shortArea =
      target.deliveryAddress.split(',').slice(-2, -1)[0]?.trim() || 'Customer Location';

    const completedEntry = {
      id: target.id,
      date,
      route: `${target.shopName} → ${shortArea}`,
      shopName: target.shopName,
      shopContact: target.shopContact,
      shopPhone: target.shopPhone,
      pickupAddress: target.pickupAddress,
      customerName: target.customerName,
      customerPhone: target.customerPhone,
      deliveryAddress: target.deliveryAddress,
      distanceKm: target.distanceKm,
      paymentMethod: target.paymentMethod,
      orderTotal: target.orderTotal,
      baseFee: target.baseFee,
      distanceBonus: target.distanceBonus,
      tip: target.tip,
      earning: target.payout,
      status: 'completed',
      pickedUpAt: target.pickedUpAt || deliveredTime,
      deliveredAt: deliveredTime,
      proofNote: proofNote.trim(),
      items: target.items,
    };

    persistState({
      ...state,
      assignedOrders: state.assignedOrders.filter((order) => order.id !== orderId),
      completedOrders: [completedEntry, ...state.completedOrders],
    });

    return { ok: true, completedOrder: completedEntry };
  };

  const getOrderById = (orderId) => {
    return (
      state.assignedOrders.find((o) => o.id === orderId) ||
      state.completedOrders.find((o) => o.id === orderId) ||
      null
    );
  };

  const earningsSummary = useMemo(() => {
    const completed = state.completedOrders;
    const totalEarnings = completed.reduce((sum, o) => sum + (o.earning || 0), 0);
    const baseTotal = completed.reduce((sum, o) => sum + (o.baseFee || 0), 0);
    const bonusTotal = completed.reduce((sum, o) => sum + (o.distanceBonus || 0), 0);
    const tipTotal = completed.reduce((sum, o) => sum + (o.tip || 0), 0);
    const avgPerDelivery =
      completed.length > 0 ? Number((totalEarnings / completed.length).toFixed(2)) : 0;

    return {
      totalEarnings,
      baseTotal,
      bonusTotal,
      tipTotal,
      avgPerDelivery,
      completedCount: completed.length,
    };
  }, [state.completedOrders]);

  const submittedRequest =
    state.partnerRequests.find((item) => item.id === state.submittedRequestId) || null;

  const loggedInPartner = state.loggedInPartnerEmail
    ? state.partnerRequests.find(
        (item) =>
          (item.email &&
            item.email.toLowerCase() === state.loggedInPartnerEmail.toLowerCase()) ||
          (item.username &&
            item.username.toLowerCase() === state.loggedInPartnerEmail.toLowerCase())
      ) || null
    : null;

  const isDeliveryAuthenticated = Boolean(state.loggedInPartnerEmail);

  const isDeliveryApproved = Boolean(
    isDeliveryAuthenticated && loggedInPartner && loggedInPartner.status === 'active'
  );

  return (
    <DeliveryContext.Provider
      value={{
        partnerRequests: state.partnerRequests,
        submittedRequest,
        loggedInPartnerEmail: state.loggedInPartnerEmail,
        loggedInPartner,
        isDeliveryAuthenticated,
        isDeliveryApproved,
        deliveryHydrated,
        partnerNotifications: state.partnerNotifications,
        adminPartnersLoading,
        refreshAdminDeliveryPartners,
        submitDeliveryRequest,
        approvePartnerRequest,
        updatePartnerRequest,
        addPartnerDirect,
        removePartnerRequest,
        markPartnerNotificationRead,
        dismissPartnerNotification,
        loginDeliveryPartner,
        loginDeliveryPartnerWithBackend,
        logoutDeliveryPartner,
        partnerProfile: state.partnerProfile,
        updatePartnerProfile,
        assignedOrders: state.assignedOrders,
        completedOrders: state.completedOrders,
        getOrderById,
        confirmOrderPickup,
        updateAssignedOrderStatus,
        confirmOrderDelivery,
        earningsSummary,
      }}
    >
      {children}
    </DeliveryContext.Provider>
  );
}

export function useDelivery() {
  return useContext(DeliveryContext);
}
