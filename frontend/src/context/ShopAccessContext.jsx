'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createAdminShopkeeperApi,
  deleteAdminShopkeeperApi,
  getAdminShopkeepersApi,
  updateAdminShopkeeperApi,
  updateAdminShopkeeperStatusApi,
} from '../apiService/adminApi';
import {
  mapShopFromApi,
} from '../apiService/adminApi';
import {
  getMyShopApplicationApi,
  registerShopWithDocsApi,
} from '../apiService/shopkeeperApi';
import { apiRequest, clearAccessToken, getAccessToken } from '../apiService/apiClient';
import { loginApi, logoutApi } from '../apiService/authApi';

const STORAGE_KEY = 'freshcart-shop-access';
const ShopAccessContext = createContext(null);

function buildShopCredentials(item) {
  const base = (item.owner || item.name || 'shop')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 10) || 'shop';
  const suffix = String(item.id).replace(/[^a-z0-9]/gi, '').slice(-4) || '1001';
  return {
    username: item.username || `shop_${base}_${suffix}`,
    generatedPassword: item.generatedPassword || `Fresh@${suffix}`,
  };
}

function getDefaultShopState() {
  return {
    shopRequests: [],
    submittedRequestId: null,
    loggedInShopEmail: '',
    notifications: [],
    shopStockAlerts: [],
  };
}

function loadInitialState() {
  const defaultState = getDefaultShopState();
  if (typeof window === 'undefined') return defaultState;
  try {
    const raw = window.sessionStorage?.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return {
      shopRequests: Array.isArray(parsed.shopRequests) ? parsed.shopRequests : [],
      submittedRequestId: parsed.submittedRequestId || null,
      loggedInShopEmail: parsed.loggedInShopEmail || '',
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      shopStockAlerts: Array.isArray(parsed.shopStockAlerts) ? parsed.shopStockAlerts : [],
    };
  } catch {
    // Ignore invalid storage data
  }
  return defaultState;
}

export function ShopAccessProvider({ children }) {
  const [state, setState] = useState(getDefaultShopState);
  const [shopHydrated, setShopHydrated] = useState(false);

  useEffect(() => {
    setState(loadInitialState());
    setShopHydrated(true);
  }, []);

  const persist = (nextState) => {
    setState(nextState);
    try {
      window.sessionStorage?.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage errors
    }
  };

  const [adminShopsLoading, setAdminShopsLoading] = useState(false);

  const refreshAdminShopkeepers = useCallback(async (statusFilter = '') => {
    if (!getAccessToken('admin')) return { ok: true, mode: 'mock' };
    setAdminShopsLoading(true);
    try {
      const shopkeepers = await getAdminShopkeepersApi(statusFilter);
      setState((prev) => {
        const nextState = { ...prev, shopRequests: shopkeepers };
        try {
          window.sessionStorage?.setItem(STORAGE_KEY, JSON.stringify(nextState));
        } catch {
          // Ignore storage errors
        }
        return nextState;
      });
      return { ok: true, mode: 'backend', shopkeepers };
    } catch (err) {
      if (err?.isNetworkUnavailable) return { ok: true, mode: 'mock' };
      return { ok: false, error: err?.message || 'Failed to load shopkeepers.' };
    } finally {
      setAdminShopsLoading(false);
    }
  }, []);

  const submitShopRequest = async ({
    name,
    shopName,
    phone,
    email,
    submittedByEmail = '',
    gstNumber,
    licenseNumber = '',
    address,
    city,
    pincode,
    photoName = '',
    documentName = '',
    photoFile = null,
    photoFiles = [],
    documentFile = null,
    documentFiles = [],
    location,
  }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const resolvedLocation = location || `${city}, ${pincode}`;

    if (getAccessToken('customer')) {
      try {
        const shopRow = await registerShopWithDocsApi(
          {
            shopName: (shopName || `${name}'s Shop`).trim(),
            ownerName: name.trim(),
            phone,
            email: normalizedEmail,
            gstNumber: (gstNumber || '').trim().toUpperCase(),
            fssaiLicence: licenseNumber.trim(),
            address: (address || '').trim(),
            city: (city || '').trim(),
            pincode: (pincode || '').trim(),
          },
          { photoFile, photoFiles, documentFile, documentFiles }
        );
        const mapped = mapShopFromApi(shopRow);
        const nextEntry = {
          ...mapped,
          submittedByEmail: (submittedByEmail || normalizedEmail).toLowerCase(),
          licenseNumber: mapped.fssaiLicence || licenseNumber.trim(),
          photoName,
          documentName,
        };
        const rest = state.shopRequests.filter((r) => r.id !== nextEntry.id);
        persist({
          ...state,
          shopRequests: [nextEntry, ...rest],
          submittedRequestId: nextEntry.id,
        });
        return { ok: true, shop: nextEntry };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not submit shop registration.' };
        }
      }
    }

    const id = `req-${Date.now()}`;
    const newEntry = {
      id,
      name: (shopName || `${name}'s Shop`).trim(),
      owner: name.trim(),
      phone: `+91 ${phone}`,
      email: normalizedEmail,
      submittedByEmail: (submittedByEmail || normalizedEmail).trim().toLowerCase(),
      gstNumber: (gstNumber || '').trim().toUpperCase(),
      licenseNumber: licenseNumber.trim(),
      address: (address || '').trim(),
      city: resolvedLocation,
      pincode: (pincode || '').trim(),
      photoName,
      documentName,
      status: 'pending',
    };

    const nextState = {
      ...state,
      shopRequests: [newEntry, ...state.shopRequests],
      submittedRequestId: id,
    };
    persist(nextState);
    return { ok: true, shop: newEntry };
  };

  const fetchMyShopApplication = useCallback(async () => {
    if (!getAccessToken('customer')) return null;
    try {
      const res = await getMyShopApplicationApi();
      if (!res) return null;
      const mapped = mapShopFromApi(res);
      const rest = state.shopRequests.filter((r) => r.id !== mapped.id);
      persist({
        ...state,
        shopRequests: [mapped, ...rest],
        submittedRequestId: mapped.id,
      });
      return mapped;
    } catch {
      return null;
    }
  }, [state]);

  const applyApprovalWithNotification = (requests, notifications, id, updates = {}) => {
    let generatedNotification = null;

    const nextRequests = requests.map((item) => {
      if (item.id !== id) return item;
      const nextStatus = updates.status ?? 'active';
      const becameActive = nextStatus === 'active' && item.status !== 'active';

      if (!becameActive) {
        const updated = { ...item, ...updates, status: nextStatus };
        if (updates.status !== undefined && updates.status !== item.status) {
          generatedNotification = {
            id: `notif-status-${Date.now()}-${id}`,
            type: 'shop_status_update',
            recipientEmail: (item.submittedByEmail || item.email || '').toLowerCase(),
            shopId: item.id,
            shopName: updated.name,
            shopStatus: nextStatus,
            previousStatus: item.status,
            title: `Shop Status Updated — ${updated.name}`,
            message: `Your store (${updated.name}) status changed from "${item.status}" to "${nextStatus}" by Admin.`,
            createdAt: new Date().toISOString().slice(0, 10),
            read: false,
          };
        }
        return updated;
      }

      if (item.username && item.generatedPassword) {
        const reactivated = { ...item, ...updates, status: 'active' };
        generatedNotification = {
          id: `notif-status-${Date.now()}-${id}`,
          type: 'shop_status_update',
          recipientEmail: (item.submittedByEmail || item.email || '').toLowerCase(),
          shopId: item.id,
          shopName: reactivated.name,
          shopStatus: 'active',
          previousStatus: item.status,
          title: `Shop Status Updated — ${reactivated.name}`,
          message: `Your store (${reactivated.name}) is now Active again. Use your assigned Shopkeeper username (${item.username}) to sign in.`,
          createdAt: new Date().toISOString().slice(0, 10),
          read: false,
        };
        return reactivated;
      }

      const creds = buildShopCredentials(item);
      const updated = {
        ...item,
        ...updates,
        status: 'active',
        username: creds.username,
        generatedPassword: creds.generatedPassword,
      };

      generatedNotification = {
        id: `notif-${Date.now()}-${id}`,
        type: 'shopkeeper_credentials',
        recipientEmail: (item.submittedByEmail || item.email || '').toLowerCase(),
        shopId: item.id,
        shopName: updated.name,
        shopStatus: 'active',
        previousStatus: item.status,
        username: creds.username,
        password: creds.generatedPassword,
        title: `Shop Approved — ${updated.name}`,
        message: `Your shop request has been approved by Admin. Sign in at /shopkeeper/login using ONLY Username: ${creds.username} and Password: ${creds.generatedPassword}.`,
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

  const approveShopRequest = async (id) => {
    if (getAccessToken('admin')) {
      try {
        const updated = await updateAdminShopkeeperStatusApi(id, 'active');
        persist({
          ...state,
          shopRequests: state.shopRequests.map((item) => (item.id === id ? updated : item)),
        });
        return { ok: true, shopkeeper: updated };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not approve shopkeeper.' };
        }
      }
    }

    const { nextRequests, nextNotifications } = applyApprovalWithNotification(
      state.shopRequests,
      state.notifications,
      id,
      { status: 'active' }
    );
    persist({
      ...state,
      shopRequests: nextRequests,
      notifications: nextNotifications,
    });
    return { ok: true };
  };

  const removeShopRequest = async (id) => {
    if (getAccessToken('admin')) {
      try {
        await deleteAdminShopkeeperApi(id);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not remove shopkeeper.' };
        }
      }
    }

    const nextRequests = state.shopRequests.filter((item) => item.id !== id);
    persist({
      ...state,
      shopRequests: nextRequests,
      submittedRequestId: state.submittedRequestId === id ? null : state.submittedRequestId,
    });
    return { ok: true };
  };

  const addShopkeeperDirect = async ({
    name,
    owner,
    email = '',
    phone = '',
    address = '',
    city,
    pincode = '',
    gstNumber = '',
    status = 'active',
  }) => {
    if (getAccessToken('admin')) {
      try {
        const { shopkeeper, tempPassword } = await createAdminShopkeeperApi({
          shopName: name,
          ownerName: owner,
          email,
          phone,
          address: address || city,
          city,
          pincode,
          gstNumber,
          status,
        });
        persist({
          ...state,
          shopRequests: [shopkeeper, ...state.shopRequests],
        });
        return { ok: true, shopkeeper, tempPassword };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not add shopkeeper.' };
        }
      }
    }

    const entry = {
      id: `sk-${Date.now()}`,
      name,
      owner,
      email: email.trim().toLowerCase(),
      phone,
      address: address || city,
      city,
      pincode,
      gstNumber,
      status: status || 'active',
    };
    persist({
      ...state,
      shopRequests: [entry, ...state.shopRequests],
    });
    return { ok: true, shopkeeper: entry };
  };

  const updateShopRequest = async (id, updates) => {
    if (getAccessToken('admin')) {
      try {
        const isStatusOnly =
          Object.keys(updates).length === 1 && updates.status !== undefined;
        const updated = isStatusOnly
          ? await updateAdminShopkeeperStatusApi(id, updates.status)
          : await updateAdminShopkeeperApi(id, {
              shopName: updates.name,
              ownerName: updates.owner,
              email: updates.email,
              phone: updates.phone,
              address: updates.address,
              city: updates.city,
              pincode: updates.pincode,
              gstNumber: updates.gstNumber,
              status: updates.status,
            });
        persist({
          ...state,
          shopRequests: state.shopRequests.map((item) => (item.id === id ? updated : item)),
        });
        return { ok: true, shopkeeper: updated };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update shopkeeper.' };
        }
      }
    }

    const { nextRequests, nextNotifications } = applyApprovalWithNotification(
      state.shopRequests,
      state.notifications,
      id,
      updates
    );
    persist({
      ...state,
      shopRequests: nextRequests,
      notifications: nextNotifications,
    });
    return { ok: true };
  };

  const loginShopkeeper = ({ identifier, email, password = '' }) => {
    const rawId = (identifier || '').trim().toLowerCase();
    if (!rawId || rawId.includes('@') || (!identifier && email)) {
      return {
        ok: false,
        reason: 'invalid_username',
        error: 'Sign in with your generated Shopkeeper username only (email is not allowed).',
      };
    }

    const matchedShop = state.shopRequests.find(
      (item) => item.username && item.username.toLowerCase() === rawId
    );

    if (matchedShop && matchedShop.generatedPassword && password !== matchedShop.generatedPassword) {
      return { ok: false, reason: 'invalid_password', shop: matchedShop };
    }

    const identityKey = matchedShop ? (matchedShop.username || matchedShop.email) : rawId;
    persist({
      ...state,
      loggedInShopEmail: identityKey,
    });

    if (matchedShop && matchedShop.status === 'active') {
      return { ok: true, shop: matchedShop };
    }
    return {
      ok: false,
      reason: matchedShop?.status || 'unregistered',
      shop: matchedShop || null,
    };
  };

  const loginShopkeeperWithBackend = async ({ identifier, email, password = '' }) => {
    const rawId = (identifier || '').trim();
    if (!rawId || rawId.includes('@') || (!identifier && email)) {
      return {
        ok: false,
        reason: 'invalid_username',
        error: 'Sign in with your generated Shopkeeper username only (email login is not allowed).',
      };
    }

    try {
      const data = await loginApi({
        identifier: rawId,
        password,
        role: 'shopkeeper',
        portal: 'shopkeeper',
      });
      const user = data?.user;
      let appShop = null;
      if (data?.accessToken) {
        try {
          const appRes = await apiRequest('/api/shopkeeper/my-application', {
            token: data.accessToken,
            role: 'shopkeeper',
          });
          appShop = appRes?.data?.shop ? mapShopFromApi(appRes.data.shop) : null;
        } catch {
          appShop = null;
        }
      }

      const cleanEmail = (user?.email || '').toLowerCase();
      const cleanUsername = (user?.username || rawId).toLowerCase();
      const resolvedShop = appShop
        ? { ...appShop, username: cleanUsername, email: cleanEmail || appShop.email }
        : {
            id: user?.user_id,
            owner: user?.fullname,
            name: user?.fullname,
            email: cleanEmail,
            username: cleanUsername,
            phone: user?.phone,
            status: user?.role === 'shopkeeper' ? 'active' : 'pending',
          };

      if (user?.role === 'shopkeeper' && resolvedShop.status === 'active') {
        const rest = state.shopRequests.filter(
          (item) =>
            item.id !== resolvedShop.id &&
            item.email?.toLowerCase() !== cleanEmail &&
            item.username?.toLowerCase() !== cleanUsername
        );
        persist({
          ...state,
          shopRequests: [resolvedShop, ...rest],
          loggedInShopEmail: cleanUsername || cleanEmail,
        });
        return { ok: true, mode: 'backend', shop: resolvedShop };
      }

      clearAccessToken('shopkeeper');
      const rest = state.shopRequests.filter((r) => r.id !== resolvedShop.id);
      persist({
        ...state,
        shopRequests: [resolvedShop, ...rest],
        loggedInShopEmail: cleanUsername || cleanEmail,
      });
      return {
        ok: false,
        mode: 'backend',
        reason: resolvedShop.status || 'pending',
        shop: resolvedShop,
      };
    } catch (err) {
      if (err?.isNetworkUnavailable) {
        return loginShopkeeper({ identifier, email, password });
      }
      if (err?.code === 'SHOPKEEPER_USERNAME_ONLY') {
        return { ok: false, reason: 'invalid_username', error: err.message };
      }
      return { ok: false, reason: 'invalid_password', error: err.message };
    }
  };

  const logoutShopkeeper = () => {
    if (getAccessToken('shopkeeper')) {
      logoutApi('shopkeeper');
    }
    persist({
      ...state,
      loggedInShopEmail: '',
    });
  };

  const markNotificationRead = (notifId) => {
    persist({
      ...state,
      notifications: state.notifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n
      ),
    });
  };

  const dismissNotification = (notifId) => {
    persist({
      ...state,
      notifications: state.notifications.filter((n) => n.id !== notifId),
    });
  };

  const sendShopLowStockAlert = ({
    inventoryId,
    shopName,
    product,
    stock,
    threshold,
    status,
  }) => {
    const entry = {
      id: `stock-alert-${inventoryId || Date.now()}`,
      inventoryId: inventoryId || null,
      shopName,
      product,
      stock: Number(stock),
      threshold: Number(threshold),
      status: status || (Number(stock) <= 0 ? 'out_of_stock' : 'low_stock'),
      title:
        Number(stock) <= 0
          ? `Out of Stock Alert — ${product}`
          : `Low Stock Alert — ${product}`,
      message: `Admin sent a low-stock alert for ${product} at ${shopName} (${stock} left, min ${threshold}). Please update inventory in the Shopkeeper Inventory page.`,
      createdAt: new Date().toISOString().slice(0, 10),
      read: false,
    };

    const existingFiltered = state.shopStockAlerts.filter(
      (item) => !(item.inventoryId && item.inventoryId === entry.inventoryId)
    );
    persist({
      ...state,
      shopStockAlerts: [entry, ...existingFiltered],
    });
    return entry;
  };

  const markShopAlertRead = (alertId) => {
    persist({
      ...state,
      shopStockAlerts: state.shopStockAlerts.map((a) =>
        a.id === alertId ? { ...a, read: true } : a
      ),
    });
  };

  const dismissShopAlert = (alertId) => {
    persist({
      ...state,
      shopStockAlerts: state.shopStockAlerts.filter((a) => a.id !== alertId),
    });
  };

  const submittedRequest =
    state.shopRequests.find((item) => item.id === state.submittedRequestId) || null;

  const loggedInShop = state.loggedInShopEmail
    ? state.shopRequests.find(
        (item) =>
          (item.email && item.email.toLowerCase() === state.loggedInShopEmail.toLowerCase()) ||
          (item.username && item.username.toLowerCase() === state.loggedInShopEmail.toLowerCase())
      ) || null
    : null;

  const isShopkeeperAuthenticated = Boolean(state.loggedInShopEmail);

  const isShopkeeperApproved = Boolean(
    isShopkeeperAuthenticated && loggedInShop && loggedInShop.status === 'active'
  );

  return (
    <ShopAccessContext.Provider
      value={{
        shopRequests: state.shopRequests,
        submittedRequest,
        loggedInShopEmail: state.loggedInShopEmail,
        loggedInShop,
        isShopkeeperAuthenticated,
        isShopkeeperApproved,
        shopHydrated,
        notifications: state.notifications,
        shopStockAlerts: state.shopStockAlerts,
        adminShopsLoading,
        refreshAdminShopkeepers,
        fetchMyShopApplication,
        submitShopRequest,
        approveShopRequest,
        removeShopRequest,
        addShopkeeperDirect,
        updateShopRequest,
        loginShopkeeper,
        loginShopkeeperWithBackend,
        logoutShopkeeper,
        markNotificationRead,
        dismissNotification,
        sendShopLowStockAlert,
        markShopAlertRead,
        dismissShopAlert,
      }}
    >
      {children}
    </ShopAccessContext.Provider>
  );
}

export function useShopkeeperAccess() {
  return useContext(ShopAccessContext);
}

export function useShopAccess() {
  const ctx = useContext(ShopAccessContext);
  if (!ctx) {
    throw new Error('useShopAccess must be used within a ShopAccessProvider');
  }
  return ctx;
}
