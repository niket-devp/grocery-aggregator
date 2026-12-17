'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getAccessToken } from '../api/apiClient';
import {
  changePasswordApi,
  deleteNotificationApi,
  forgotPasswordApi,
  listNotificationsApi,
  loginApi,
  logoutApi,
  markNotificationReadApi,
  signupApi,
  updateProfileApi,
} from '../api/authApi';

const CustomerContext = createContext(null);

export const ORDER_STATUS_STEPS = [
  'placed',
  'accepted',
  'packed',
  'picked_up',
  'out_for_delivery',
  'delivered',
];

export const RETURN_STATUS_STEPS = [
  'delivered',
  'return_requested',
  'return_approved',
  'returned',
];

export const REPLACE_STATUS_STEPS = [
  'delivered',
  'replace_requested',
  'replace_approved',
  'replaced',
];

export const SHOP_DELIVERY_PARTNERS = {};

const EMPTY_CUSTOMER = {
  id: '',
  name: '',
  username: '',
  email: '',
  phone: '',
  address: '',
  photoUrl: '',
  notificationsEnabled: true,
  defaultPincode: '',
  addresses: [],
};

const DELIVERED_EQUIVALENT_STATUSES = new Set([
  'delivered',
  'return_requested',
  'return_approved',
  'returned',
  'replace_requested',
  'replace_approved',
  'replaced',
]);

export function getDeliveryPartnerForShop() {
  return 'Auto-assigned upon acceptance';
}

function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function calculateCartTotals(cartItems) {
  let itemCount = 0;
  let mrpTotal = 0;
  let subtotal = 0;

  cartItems.forEach((item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const price = Math.max(0, Number(item.price) || 0);
    const unitMrp = item.mrp && item.mrp > price ? Number(item.mrp) : price;
    itemCount += qty;
    mrpTotal += unitMrp * qty;
    subtotal += price * qty;
  });

  mrpTotal = roundCurrency(mrpTotal);
  subtotal = roundCurrency(subtotal);
  const discount = roundCurrency(Math.max(0, mrpTotal - subtotal));
  const deliveryFee = subtotal === 0 || subtotal >= 499 ? 0 : 25;
  const total = roundCurrency(subtotal + deliveryFee);

  return { itemCount, mrpTotal, subtotal, discount, deliveryFee, total };
}

export function groupCartByShop(cartItems) {
  const byShop = new Map();
  cartItems.forEach((item) => {
    const shopName = item.shopName || 'Partner Store';
    if (!byShop.has(shopName)) {
      byShop.set(shopName, []);
    }
    byShop.get(shopName).push(item);
  });

  return Array.from(byShop.entries()).map(([shopName, items]) => ({
    shopName,
    deliveryPartner: getDeliveryPartnerForShop(shopName),
    items,
    totals: calculateCartTotals(items),
  }));
}

const CUSTOMER_AUTH_KEY = 'freshcart-customer-auth';
const CUSTOMER_NOTIFS_KEY = 'freshcart-customer-notifications';

function loadAuthSession() {
  const fallback = { customer: EMPTY_CUSTOMER, isAuthenticated: false };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage?.getItem(CUSTOMER_AUTH_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      customer: parsed.customer || EMPTY_CUSTOMER,
      isAuthenticated: Boolean(parsed.isAuthenticated),
    };
  } catch {
    return fallback;
  }
}

function loadCustomerNotifications() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage?.getItem(CUSTOMER_NOTIFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CustomerProvider({ children }) {
  const [customer, setCustomer] = useState(EMPTY_CUSTOMER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [customerNotifications, setCustomerNotifications] = useState([]);

  useEffect(() => {
    const restoredAuth = loadAuthSession();
    if (restoredAuth.isAuthenticated) {
      setCustomer(restoredAuth.customer);
      setIsAuthenticated(true);
      if (getAccessToken('customer')) {
        syncBackendNotifications();
      }
    }
    const restoredNotifs = loadCustomerNotifications();
    if (restoredNotifs.length > 0) {
      setCustomerNotifications(restoredNotifs);
    }

    const handleFocus = () => {
      if (getAccessToken('customer')) {
        syncBackendNotifications();
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistNotifications = (nextNotifications) => {
    setCustomerNotifications(nextNotifications);
    try {
      window.sessionStorage?.setItem(CUSTOMER_NOTIFS_KEY, JSON.stringify(nextNotifications));
    } catch {
      // Ignore storage errors
    }
  };

  const persistAuth = (nextCustomer, nextAuth) => {
    setCustomer(nextCustomer);
    setIsAuthenticated(nextAuth);
    try {
      window.sessionStorage?.setItem(
        CUSTOMER_AUTH_KEY,
        JSON.stringify({ customer: nextCustomer, isAuthenticated: nextAuth })
      );
    } catch {
      // Ignore storage errors
    }
  };

  const loginCustomer = ({ email, name }) => {
    const nextCustomer = {
      ...customer,
      email: email || customer.email,
      name: name || customer.name,
    };
    persistAuth(nextCustomer, true);
  };

  const mapBackendProfile = (profile, fallbackEmail = '') => ({
    ...customer,
    id: profile?.user_id || customer.id,
    name: profile?.fullname || customer.name,
    username: profile?.username || customer.username,
    email: profile?.email || fallbackEmail || customer.email,
    phone: profile?.phone || customer.phone,
    address: profile?.address || customer.address,
    photoUrl: profile?.photo || customer.photoUrl,
    notificationsEnabled: profile?.notification_status ?? customer.notificationsEnabled,
    defaultPincode: profile?.pincode || customer.defaultPincode,
  });

  const syncBackendNotifications = async () => {
    if (!getAccessToken('customer')) return;
    try {
      const remote = await listNotificationsApi('customer');
      const mapped = remote.map((n) => {
        const meta = n.metadata || {};
        return {
          id: n.id,
          type: n.type || 'info',
          title: n.title,
          message: n.message,
          metadata: meta,
          productId: meta.shop_product_id || null,
          shopId: meta.shop_id || null,
          shopName: meta.shop_name || '',
          shopStatus: meta.status || '',
          previousStatus: meta.previous_status || '',
          productName: meta.productName || '',
          stock: meta.stock ?? null,
          threshold: meta.threshold ?? null,
          username: meta.username || '',
          password: meta.temporaryPassword || '',
          createdAt: String(n.created_at || '').slice(0, 10),
          read: Boolean(n.is_read),
        };
      });
      setCustomerNotifications((prev) => {
        const backendIds = new Set(mapped.map((m) => m.id));
        const localOnly = prev.filter((item) => !backendIds.has(item.id) && item.type === 'out_of_stock');
        const nextList = [...mapped, ...localOnly];
        try {
          window.sessionStorage?.setItem(CUSTOMER_NOTIFS_KEY, JSON.stringify(nextList));
        } catch {
          // Ignore storage errors
        }
        return nextList;
      });
    } catch {
      // Keep existing local notifications if offline
    }
  };

  const loginCustomerWithBackend = async ({ identifier, email, password }) => {
    const loginId = (identifier || email || '').trim();
    try {
      const data = await loginApi({ identifier: loginId, password, role: 'customer' });
      const mapped = mapBackendProfile(data?.user, loginId);
      persistAuth(mapped, true);
      await syncBackendNotifications();
      return { ok: true, mode: 'backend', user: mapped };
    } catch (err) {
      if (err?.isNetworkUnavailable) {
        loginCustomer({ email: loginId });
        return { ok: true, mode: 'mock' };
      }
      throw err;
    }
  };

  const registerCustomer = ({ name, username, email, phone }) => {
    const nextCustomer = {
      ...customer,
      name: name || customer.name,
      username: username || customer.username,
      email: email || customer.email,
      phone: phone || customer.phone,
    };
    persistAuth(nextCustomer, false);
  };

  const registerCustomerWithBackend = async ({
    name,
    username,
    email,
    phone,
    address = '',
    pincode = '411001',
    password,
    confirmPassword,
  }) => {
    const trimmedName = String(name || '').trim();
    const parts = trimmedName.split(/\s+/).filter(Boolean);
    const firstName = parts[0] || trimmedName;
    const lastName = parts.slice(1).join(' ');
    const chosenUsername =
      String(username || '').trim().toLowerCase() ||
      `${email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').slice(0, 14)}_${String(Date.now()).slice(-4)}`;

    try {
      const data = await signupApi({
        fullname: trimmedName,
        firstName,
        lastName,
        username: chosenUsername,
        email: email.trim(),
        phone: phone.replace(/\D/g, '').slice(-10),
        address,
        pincode,
        password,
        confirmPassword: confirmPassword ?? password,
      });
      registerCustomer({
        name: data?.user?.fullname || trimmedName,
        username: data?.user?.username || chosenUsername,
        email: data?.user?.email || email.trim(),
        phone: data?.user?.phone || phone.trim(),
      });
      return { ok: true, mode: 'backend' };
    } catch (err) {
      if (err?.isNetworkUnavailable) {
        registerCustomer({ name: trimmedName, username: chosenUsername, email, phone });
        return { ok: true, mode: 'mock' };
      }
      throw err;
    }
  };

  const logoutCustomer = () => {
    logoutApi('customer');
    persistAuth(customer, false);
  };

  const updateProfile = (updates) => {
    const nextCustomer = { ...customer, ...updates };
    persistAuth(nextCustomer, isAuthenticated);
    if (getAccessToken('customer')) {
      updateProfileApi(
        {
          fullname: nextCustomer.name,
          phone: nextCustomer.phone,
          address: nextCustomer.address,
          photo: nextCustomer.photoUrl,
          notificationStatus: nextCustomer.notificationsEnabled,
          pincode: nextCustomer.defaultPincode || undefined,
        },
        'customer'
      ).catch(() => {});
    }
  };

  const changePasswordWithBackend = async ({ currentPassword, newPassword }) => {
    if (!getAccessToken('customer')) return { ok: true, mode: 'mock' };
    await changePasswordApi({ currentPassword, newPassword }, 'customer');
    return { ok: true, mode: 'backend' };
  };

  const forgotPasswordWithBackend = async (email) => {
    try {
      await forgotPasswordApi(email);
      return { ok: true, mode: 'backend' };
    } catch (err) {
      if (err?.isNetworkUnavailable) {
        return { ok: true, mode: 'mock' };
      }
      throw err;
    }
  };

  const addAddress = (newAddress) => {
    const id = `addr-${Date.now()}`;
    const shouldBeDefault = Boolean(newAddress.isDefault) || customer.addresses.length === 0;
    const baseAddresses = shouldBeDefault
      ? customer.addresses.map((a) => ({ ...a, isDefault: false }))
      : customer.addresses;
    const nextAddresses = [
      ...baseAddresses,
      { ...newAddress, id, isDefault: shouldBeDefault },
    ];
    persistAuth({ ...customer, addresses: nextAddresses }, isAuthenticated);
  };

  const updateAddress = (addressId, updates) => {
    const wantsDefault = updates.isDefault === true;
    const nextAddresses = customer.addresses.map((addr) => {
      if (addr.id === addressId) {
        return { ...addr, ...updates };
      }
      return wantsDefault ? { ...addr, isDefault: false } : addr;
    });
    persistAuth({ ...customer, addresses: nextAddresses }, isAuthenticated);
  };

  const removeAddress = (addressId) => {
    const remaining = customer.addresses.filter((addr) => addr.id !== addressId);
    if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    persistAuth({ ...customer, addresses: remaining }, isAuthenticated);
  };

  const setDefaultAddress = (addressId) => {
    const nextAddresses = customer.addresses.map((addr) => ({
      ...addr,
      isDefault: addr.id === addressId,
    }));
    const target = nextAddresses.find((a) => a.id === addressId);
    persistAuth(
      {
        ...customer,
        addresses: nextAddresses,
        defaultPincode: target?.pincode || customer.defaultPincode,
      },
      isAuthenticated
    );
  };

  const addToCart = (product) => {
    if (!product || (typeof product.stock === 'number' && product.stock <= 0)) {
      return;
    }
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        const maxStock = typeof product.stock === 'number' ? product.stock : Infinity;
        if (existing.quantity >= maxStock) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const incrementQuantity = (productId) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== productId) return item;
        const maxStock = typeof item.stock === 'number' ? item.stock : Infinity;
        if (item.quantity >= maxStock) return item;
        return { ...item, quantity: item.quantity + 1 };
      })
    );
  };

  const decrementQuantity = (productId) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const getCartQuantity = (productId) => {
    return cartItems.find((item) => item.id === productId)?.quantity || 0;
  };

  const shopGroups = useMemo(() => groupCartByShop(cartItems), [cartItems]);

  const cartTotals = useMemo(() => {
    if (shopGroups.length === 0) {
      return { itemCount: 0, mrpTotal: 0, subtotal: 0, discount: 0, deliveryFee: 0, total: 0 };
    }
    return shopGroups.reduce(
      (acc, group) => ({
        itemCount: acc.itemCount + group.totals.itemCount,
        mrpTotal: roundCurrency(acc.mrpTotal + group.totals.mrpTotal),
        subtotal: roundCurrency(acc.subtotal + group.totals.subtotal),
        discount: roundCurrency(acc.discount + group.totals.discount),
        deliveryFee: roundCurrency(acc.deliveryFee + group.totals.deliveryFee),
        total: roundCurrency(acc.total + group.totals.total),
      }),
      { itemCount: 0, mrpTotal: 0, subtotal: 0, discount: 0, deliveryFee: 0, total: 0 }
    );
  }, [shopGroups]);

  const placeOrder = ({ address, paymentMethod, paymentSummary = '' }) => {
    if (cartItems.length === 0) return null;

    const batchId = `BATCH-${Date.now()}`;
    const baseNumber = 1043 + orders.length;
    const date = new Date().toISOString().slice(0, 10);

    const createdOrders = shopGroups.map((group, idx) => ({
      id: `ORD-${baseNumber + idx}`,
      batchId,
      date,
      shopName: group.shopName,
      status: 'placed',
      paymentMethod,
      paymentSummary: paymentSummary || paymentMethod,
      deliveryPartner: group.deliveryPartner,
      address,
      items: group.items.map((item) => ({
        productId: item.id,
        name: item.name,
        unit: item.unit,
        quantity: item.quantity,
        price: item.price,
        mrp: item.mrp || item.price,
        emoji: item.emoji || '🛒',
      })),
      ...group.totals,
    }));

    setOrders((prev) => [...createdOrders, ...prev]);
    setCartItems([]);
    return {
      primaryOrder: createdOrders[0],
      orders: createdOrders,
    };
  };

  const getOrderById = (orderId) => orders.find((order) => order.id === orderId) || null;

  const getBatchOrdersForOrder = (orderId) => {
    const target = getOrderById(orderId);
    if (!target) return [];
    if (!target.batchId) return [target];
    return orders.filter((o) => o.batchId === target.batchId);
  };

  const advanceOrderStatus = (orderId) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const steps =
          RETURN_STATUS_STEPS.includes(order.status) && order.status !== 'delivered'
            ? RETURN_STATUS_STEPS
            : REPLACE_STATUS_STEPS.includes(order.status) && order.status !== 'delivered'
              ? REPLACE_STATUS_STEPS
              : ORDER_STATUS_STEPS;

        const currentIndex = steps.indexOf(order.status);
        if (currentIndex === -1 || currentIndex >= steps.length - 1) {
          return order;
        }
        return { ...order, status: steps[currentIndex + 1] };
      })
    );
  };

  const requestOrderResolution = ({ orderId, type, reason, note = '' }) => {
    const target = getOrderById(orderId);
    if (!target || target.status !== 'delivered') {
      return { ok: false, error: 'Return or replacement can only be requested for delivered orders.' };
    }
    if (!reason || !reason.trim()) {
      return { ok: false, error: 'Please select a reason.' };
    }

    const nextStatus = type === 'return' ? 'return_requested' : 'replace_requested';
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: nextStatus,
              resolution: {
                type,
                reason: reason.trim(),
                note: note.trim(),
                requestedAt: new Date().toISOString().slice(0, 10),
              },
            }
          : order
      )
    );
    return { ok: true, status: nextStatus };
  };

  const requestProductResolution = ({ orderId, productId, type, reason, note = '' }) => {
    const target = getOrderById(orderId);
    if (!target || !DELIVERED_EQUIVALENT_STATUSES.has(target.status)) {
      return { ok: false, error: 'Product return or replacement is only available after delivery.' };
    }
    if (!reason || !reason.trim()) {
      return { ok: false, error: 'Please select a reason.' };
    }

    const nextStatus = type === 'return' ? 'return_requested' : 'replace_requested';
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          items: order.items.map((item) =>
            item.productId === productId
              ? {
                  ...item,
                  resolution: {
                    type,
                    status: nextStatus,
                    reason: reason.trim(),
                    note: note.trim(),
                    requestedAt: new Date().toISOString().slice(0, 10),
                  },
                }
              : item
          ),
        };
      })
    );
    return { ok: true, status: nextStatus };
  };

  const advanceProductResolution = ({ orderId, productId }) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          items: order.items.map((item) => {
            if (item.productId !== productId || !item.resolution) return item;
            const steps =
              item.resolution.type === 'return'
                ? RETURN_STATUS_STEPS
                : REPLACE_STATUS_STEPS;
            const idx = steps.indexOf(item.resolution.status);
            if (idx === -1 || idx >= steps.length - 1) return item;
            return {
              ...item,
              resolution: {
                ...item.resolution,
                status: steps[idx + 1],
              },
            };
          }),
        };
      })
    );
  };

  const purchasedProductIds = useMemo(() => {
    const set = new Set();
    orders.forEach((order) => {
      if (DELIVERED_EQUIVALENT_STATUSES.has(order.status)) {
        order.items.forEach((item) => set.add(item.productId));
      }
    });
    return set;
  }, [orders]);

  const canRateProduct = (productId) => purchasedProductIds.has(productId);

  const submitProductRating = ({ productId, rating, comment }) => {
    if (!canRateProduct(productId)) {
      return { ok: false, error: 'You can only rate products from delivered orders.' };
    }

    const entry = {
      productId,
      rating: Number(rating),
      comment: comment.trim(),
      date: new Date().toISOString().slice(0, 10),
      author: customer.name,
    };

    setRatings((prev) => {
      const filtered = prev.filter(
        (r) => !(r.productId === productId && r.author === customer.name)
      );
      return [entry, ...filtered];
    });

    return { ok: true };
  };

  const getProductRatings = (productId) =>
    ratings.filter((r) => r.productId === productId);

  const hasRequestedStockNotify = (productId) =>
    customerNotifications.some(
      (n) => n.type === 'out_of_stock' && n.productId === productId
    );

  const requestOutOfStockNotify = (product) => {
    if (!product) return null;
    const existing = customerNotifications.find(
      (n) => n.type === 'out_of_stock' && n.productId === product.id
    );
    if (existing) {
      return existing;
    }

    const entry = {
      id: `oos-${product.id}-${Date.now()}`,
      type: 'out_of_stock',
      productId: product.id,
      productName: product.name,
      shopName: product.shopName || 'Partner Store',
      title: `Out of Stock Alert — ${product.name}`,
      message: `${product.name} (${product.shopName || 'Partner Store'}) is currently out of stock. You will be notified as soon as it is back in stock.`,
      createdAt: new Date().toISOString().slice(0, 10),
      read: false,
    };

    persistNotifications([entry, ...customerNotifications]);
    return entry;
  };

  const markCustomerNotificationRead = async (notifId) => {
    if (getAccessToken('customer') && !String(notifId).startsWith('oos-')) {
      await markNotificationReadApi(notifId, 'customer');
    }
    persistNotifications(
      customerNotifications.map((n) => (n.id === notifId ? { ...n, read: true } : n))
    );
  };

  const dismissCustomerNotification = async (notifId) => {
    if (getAccessToken('customer') && !String(notifId).startsWith('oos-')) {
      await deleteNotificationApi(notifId, 'customer');
    }
    persistNotifications(customerNotifications.filter((n) => n.id !== notifId));
  };

  return (
    <CustomerContext.Provider
      value={{
        customer,
        isAuthenticated,
        loginCustomer,
        loginCustomerWithBackend,
        registerCustomer,
        registerCustomerWithBackend,
        logoutCustomer,
        updateProfile,
        changePasswordWithBackend,
        forgotPasswordWithBackend,
        syncBackendNotifications,
        addAddress,
        updateAddress,
        removeAddress,
        setDefaultAddress,
        cartItems,
        shopGroups,
        addToCart,
        incrementQuantity,
        decrementQuantity,
        removeFromCart,
        clearCart,
        getCartQuantity,
        cartTotals,
        orders,
        placeOrder,
        getOrderById,
        getBatchOrdersForOrder,
        advanceOrderStatus,
        requestOrderResolution,
        requestProductResolution,
        advanceProductResolution,
        ratings,
        purchasedProductIds,
        canRateProduct,
        submitProductRating,
        getProductRatings,
        customerNotifications,
        hasRequestedStockNotify,
        requestOutOfStockNotify,
        markCustomerNotificationRead,
        dismissCustomerNotification,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) {
    throw new Error('useCustomer must be used within a CustomerProvider');
  }
  return ctx;
}
