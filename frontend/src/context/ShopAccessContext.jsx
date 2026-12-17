'use client';

import { createContext, useContext, useState } from 'react';
import { clearAccessToken, getAccessToken } from '../api/apiClient';
import { loginApi, logoutApi } from '../api/authApi';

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

function loadInitialState() {
  const defaultState = {
    shopRequests: [],
    submittedRequestId: null,
    loggedInShopEmail: '',
    notifications: [],
    shopStockAlerts: [],
  };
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
  const [state, setState] = useState(loadInitialState);

  const persist = (nextState) => {
    setState(nextState);
    try {
      window.sessionStorage?.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage errors
    }
  };

  const submitShopRequest = ({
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
    location,
  }) => {
    const id = `req-${Date.now()}`;
    const normalizedEmail = email.trim().toLowerCase();
    const resolvedLocation = location || `${city}, ${pincode}`;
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
    return newEntry;
  };

  const applyApprovalWithNotification = (requests, notifications, id, updates = {}) => {
    let generatedNotification = null;

    const nextRequests = requests.map((item) => {
      if (item.id !== id) return item;
      const nextStatus = updates.status ?? 'active';
      const becameActive = nextStatus === 'active' && item.status !== 'active';

      if (!becameActive) {
        return { ...item, ...updates, status: nextStatus };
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
        recipientEmail: (item.submittedByEmail || item.email || '').toLowerCase(),
        shopId: item.id,
        shopName: updated.name,
        username: creds.username,
        password: creds.generatedPassword,
        title: `Shop Approved — ${updated.name}`,
        message: `Your shop request has been approved by Admin. Sign in at /shopkeeper/login using Username: ${creds.username} and Password: ${creds.generatedPassword}.`,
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

  const approveShopRequest = (id) => {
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
  };

  const removeShopRequest = (id) => {
    const nextRequests = state.shopRequests.filter((item) => item.id !== id);
    persist({
      ...state,
      shopRequests: nextRequests,
      submittedRequestId: state.submittedRequestId === id ? null : state.submittedRequestId,
    });
  };

  const addShopkeeperDirect = ({ name, owner, email = '', city }) => {
    const entry = {
      id: `sk-${Date.now()}`,
      name,
      owner,
      email: email.trim().toLowerCase(),
      city,
      status: 'active',
    };
    persist({
      ...state,
      shopRequests: [entry, ...state.shopRequests],
    });
  };

  const updateShopRequest = (id, updates) => {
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
  };

  const loginShopkeeper = ({ identifier, email, password = '' }) => {
    const rawId = (identifier || email || '').trim().toLowerCase();
    const matchedShop = state.shopRequests.find(
      (item) =>
        (item.username && item.username.toLowerCase() === rawId) ||
        (item.email && item.email.toLowerCase() === rawId)
    );

    if (matchedShop && matchedShop.generatedPassword && password !== matchedShop.generatedPassword) {
      return { ok: false, reason: 'invalid_password', shop: matchedShop };
    }

    const identityKey = matchedShop ? (matchedShop.email || matchedShop.username) : rawId;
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
    const rawId = (identifier || email || '').trim();
    try {
      const data = await loginApi({ identifier: rawId, password, role: 'shopkeeper' });
      const user = data?.user;
      if (user?.role === 'shopkeeper') {
        const cleanEmail = (user.email || rawId).toLowerCase();
        const exists = state.shopRequests.some(
          (item) => item.email?.toLowerCase() === cleanEmail || item.username?.toLowerCase() === user.username?.toLowerCase()
        );
        const nextRequests = exists
          ? state.shopRequests.map((item) =>
              item.email?.toLowerCase() === cleanEmail ? { ...item, status: 'active' } : item
            )
          : [
              {
                id: user.user_id,
                owner: user.fullname,
                name: user.fullname,
                email: cleanEmail,
                username: user.username,
                phone: user.phone,
                status: 'active',
              },
              ...state.shopRequests,
            ];
        persist({ ...state, shopRequests: nextRequests, loggedInShopEmail: cleanEmail });
        return { ok: true, mode: 'backend', shop: { email: cleanEmail, status: 'active' } };
      }
      clearAccessToken('shopkeeper');
      persist({ ...state, loggedInShopEmail: (user?.email || rawId).toLowerCase() });
      return { ok: false, mode: 'backend', reason: 'pending', shop: null };
    } catch (err) {
      if (err?.isNetworkUnavailable) {
        return loginShopkeeper({ identifier, email, password });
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
        notifications: state.notifications,
        shopStockAlerts: state.shopStockAlerts,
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
