'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getAccessToken } from '../apiService/apiClient';
import {
  addCartItemApi,
  cancelCustomerOrderApi,
  checkoutOrderApi,
  createAddressApi,
  deleteAddressApi,
  deleteCartItemApi,
  getCartApi,
  getCustomerOrderDetailApi,
  getOrderInvoiceApi,
  listAddressesApi,
  listCustomerOrdersApi,
  normalizeInvoiceFromApi,
  notifyOutOfStockApi,
  ratePurchasedProductApi,
  requestReturnOrReplacementApi,
  updateAddressApi,
  updateCartItemApi,
  validateOfferApi,
} from '../apiService/customerApi';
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
} from '../apiService/authApi';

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
        syncCustomerBackendData();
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

  const syncCustomerBackendData = async ({ guestCartItems = [] } = {}) => {
    if (!getAccessToken('customer')) return;
    try {
      if (guestCartItems.length > 0) {
        await Promise.allSettled(
          guestCartItems.map((item) => addCartItemApi(item.id, item.quantity || 1))
        );
      }

      const [addrRes, cartRes, ordersRes] = await Promise.allSettled([
        listAddressesApi(),
        getCartApi(),
        listCustomerOrdersApi(),
      ]);

      if (addrRes.status === 'fulfilled') {
        setCustomer((prev) => {
          const nextCustomer = { ...prev, addresses: addrRes.value };
          try {
            window.sessionStorage?.setItem(
              CUSTOMER_AUTH_KEY,
              JSON.stringify({ customer: nextCustomer, isAuthenticated: true })
            );
          } catch {
            // Ignore storage errors
          }
          return nextCustomer;
        });
      }

      if (cartRes.status === 'fulfilled') {
        setCartItems(cartRes.value.items || []);
      }

      if (ordersRes.status === 'fulfilled') {
        setOrders(ordersRes.value || []);
      }
    } catch {
      // Keep local state if offline
    }
  };

  const loginCustomerWithBackend = async ({ identifier, email, password }) => {
    const loginId = (identifier || email || '').trim();
    const guestCartSnapshot = [...cartItems];
    try {
      const data = await loginApi({ identifier: loginId, password, role: 'customer' });
      const mapped = mapBackendProfile(data?.user, loginId);
      persistAuth(mapped, true);
      await Promise.allSettled([
        syncBackendNotifications(),
        syncCustomerBackendData({ guestCartItems: guestCartSnapshot }),
      ]);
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
    const hadBackendToken = Boolean(getAccessToken('customer'));
    logoutApi('customer');
    persistAuth(hadBackendToken ? EMPTY_CUSTOMER : customer, false);
    if (hadBackendToken) {
      setCartItems([]);
      setOrders([]);
    }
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

  const addAddress = async (newAddress) => {
    const tempId = `local-addr-${Date.now()}`;
    const shouldBeDefault = Boolean(newAddress.isDefault) || customer.addresses.length === 0;
    const baseAddresses = shouldBeDefault
      ? customer.addresses.map((a) => ({ ...a, isDefault: false }))
      : customer.addresses;
    const optimisticEntry = { ...newAddress, id: tempId, isDefault: shouldBeDefault };
    const nextAddresses = [...baseAddresses, optimisticEntry];
    persistAuth({ ...customer, addresses: nextAddresses }, isAuthenticated);

    if (getAccessToken('customer')) {
      try {
        const created = await createAddressApi({
          ...newAddress,
          isDefault: shouldBeDefault,
        });
        setCustomer((prev) => {
          const updated = prev.addresses.map((a) => (a.id === tempId ? created : a));
          const next = { ...prev, addresses: updated };
          try {
            window.sessionStorage?.setItem(
              CUSTOMER_AUTH_KEY,
              JSON.stringify({ customer: next, isAuthenticated: true })
            );
          } catch {
            // Ignore storage errors
          }
          return next;
        });
        return { ok: true, address: created };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not save address.' };
        }
      }
    }
    return { ok: true, address: optimisticEntry };
  };

  const updateAddress = async (addressId, updates) => {
    const wantsDefault = updates.isDefault === true;
    const nextAddresses = customer.addresses.map((addr) => {
      if (addr.id === addressId) {
        return { ...addr, ...updates };
      }
      return wantsDefault ? { ...addr, isDefault: false } : addr;
    });
    persistAuth({ ...customer, addresses: nextAddresses }, isAuthenticated);

    if (getAccessToken('customer') && !String(addressId).startsWith('local-addr-')) {
      try {
        const updated = await updateAddressApi(addressId, updates);
        setCustomer((prev) => ({
          ...prev,
          addresses: prev.addresses.map((a) => (a.id === addressId ? updated : a)),
        }));
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update address.' };
        }
      }
    }
    return { ok: true };
  };

  const removeAddress = async (addressId) => {
    const remaining = customer.addresses.filter((addr) => addr.id !== addressId);
    if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    persistAuth({ ...customer, addresses: remaining }, isAuthenticated);

    if (getAccessToken('customer') && !String(addressId).startsWith('local-addr-')) {
      try {
        await deleteAddressApi(addressId);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not remove address.' };
        }
      }
    }
    return { ok: true };
  };

  const setDefaultAddress = async (addressId) => {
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

    if (getAccessToken('customer') && !String(addressId).startsWith('local-addr-')) {
      try {
        await updateAddressApi(addressId, { isDefault: true });
      } catch {
        // Keep optimistic default
      }
    }
    return { ok: true };
  };

  const addToCart = async (product) => {
    if (!product || (typeof product.stock === 'number' && product.stock <= 0)) {
      return;
    }
    const existing = cartItems.find((item) => item.id === product.id);
    const maxStock = typeof product.stock === 'number' ? product.stock : Infinity;
    const nextQty = existing ? existing.quantity + 1 : 1;
    if (nextQty > maxStock) return;

    setCartItems((prev) => {
      const match = prev.find((item) => item.id === product.id);
      if (match) {
        const limit = typeof product.stock === 'number' ? product.stock : Infinity;
        if (match.quantity >= limit) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });

    if (getAccessToken('customer')) {
      try {
        const saved = await addCartItemApi(product.id, nextQty);
        if (saved?.cart_items_id) {
          setCartItems((prev) =>
            prev.map((item) =>
              item.id === product.id
                ? { ...item, cartItemId: saved.cart_items_id, quantity: saved.quantity ?? item.quantity }
                : item
            )
          );
        }
      } catch {
        // Keep optimistic state if offline
      }
    }
  };

  const incrementQuantity = async (productId) => {
    const existing = cartItems.find((item) => item.id === productId);
    if (!existing) return;
    const maxStock = typeof existing.stock === 'number' ? existing.stock : Infinity;
    if (existing.quantity >= maxStock) return;
    const nextQty = existing.quantity + 1;

    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== productId) return item;
        const limit = typeof item.stock === 'number' ? item.stock : Infinity;
        if (item.quantity >= limit) return item;
        return { ...item, quantity: item.quantity + 1 };
      })
    );

    if (getAccessToken('customer')) {
      try {
        if (existing.cartItemId) {
          await updateCartItemApi(existing.cartItemId, nextQty);
        } else {
          const saved = await addCartItemApi(productId, nextQty);
          if (saved?.cart_items_id) {
            setCartItems((prev) =>
              prev.map((item) =>
                item.id === productId ? { ...item, cartItemId: saved.cart_items_id } : item
              )
            );
          }
        }
      } catch {
        // Keep local cart responsive
      }
    }
  };

  const decrementQuantity = async (productId) => {
    const existing = cartItems.find((item) => item.id === productId);
    if (!existing) return;
    const nextQty = existing.quantity - 1;

    setCartItems((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );

    if (getAccessToken('customer') && existing.cartItemId) {
      try {
        if (nextQty <= 0) {
          await deleteCartItemApi(existing.cartItemId);
        } else {
          await updateCartItemApi(existing.cartItemId, nextQty);
        }
      } catch {
        // Keep local cart responsive
      }
    }
  };

  const removeFromCart = async (productId) => {
    const existing = cartItems.find((item) => item.id === productId);
    setCartItems((prev) => prev.filter((item) => item.id !== productId));

    if (getAccessToken('customer') && existing?.cartItemId) {
      try {
        await deleteCartItemApi(existing.cartItemId);
      } catch {
        // Keep local cart responsive
      }
    }
  };

  const clearCart = async () => {
    const snapshot = [...cartItems];
    setCartItems([]);

    if (getAccessToken('customer')) {
      await Promise.allSettled(
        snapshot
          .filter((item) => item.cartItemId)
          .map((item) => deleteCartItemApi(item.cartItemId))
      );
    }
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

  const validateCouponCode = async (code) => {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) {
      return { ok: false, error: 'Enter a promo code.' };
    }
    if (getAccessToken('customer')) {
      try {
        const res = await validateOfferApi(clean, cartTotals.subtotal);
        return { ok: true, offer: res?.offer, discountAmount: Number(res?.discountAmount || 0) };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Invalid or expired offer code.' };
        }
      }
    }
    if (clean === 'FRESH50') {
      if (cartTotals.subtotal < 499) {
        return { ok: false, error: 'Minimum order amount of ₹499 is required for this offer.' };
      }
      return { ok: true, offer: { code: 'FRESH50' }, discountAmount: 50 };
    }
    return { ok: false, error: 'Invalid or expired offer code.' };
  };

  const placeOrder = async ({
    address,
    addressId = '',
    paymentMethod,
    paymentDetails = {},
    paymentSummary = '',
    couponCode = '',
  }) => {
    if (cartItems.length === 0) return null;

    if (getAccessToken('customer')) {
      try {
        // Ensure cart items exist on backend before checkout if any lacked cartItemId
        const unsynced = cartItems.filter((item) => !item.cartItemId);
        if (unsynced.length > 0) {
          await Promise.all(unsynced.map((item) => addCartItemApi(item.id, item.quantity || 1)));
        }

        const isRealUuid = addressId && !String(addressId).startsWith('addr-');
        const res = await checkoutOrderApi({
          addressId: isRealUuid ? addressId : null,
          addressSnapshot: {
            label: 'Home',
            full_name: address.fullName,
            phone: address.phone,
            street: address.street,
            city: address.city,
            pincode: address.pincode,
          },
          paymentMethod,
          paymentDetails,
          couponCode,
        });

        const sharedBatch = `BATCH-${Date.now()}`;
        const createdOrders = (res.orders || []).map((ord) => ({
          ...ord,
          batchId: sharedBatch,
        }));
        setOrders((prev) => [...createdOrders, ...prev]);
        setCartItems([]);
        return {
          ok: true,
          primaryOrder: createdOrders[0],
          orders: createdOrders,
        };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Unable to place order.' };
        }
      }
    }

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
      ok: true,
      primaryOrder: createdOrders[0],
      orders: createdOrders,
    };
  };

  const refreshOrders = useCallback(async (filters = {}) => {
    if (!getAccessToken('customer')) return { ok: true, mode: 'mock' };
    try {
      const list = await listCustomerOrdersApi(filters);
      setOrders(list);
      return { ok: true, orders: list };
    } catch (err) {
      return { ok: false, error: err?.message || 'Could not load orders.' };
    }
  }, []);

  const getOrderById = (orderId) =>
    orders.find((order) => order.id === orderId || order.rawId === orderId) || null;

  const fetchOrderDetail = useCallback(async (orderId) => {
    if (!getAccessToken('customer') || !orderId) return null;
    try {
      const target = orders.find((o) => o.id === orderId || o.rawId === orderId);
      const lookupId = target?.rawId || orderId;
      if (String(lookupId).startsWith('ORD-')) return target || null;
      const fresh = await getCustomerOrderDetailApi(lookupId);
      if (fresh) {
        setOrders((prev) => {
          const exists = prev.some((o) => o.rawId === fresh.rawId || o.id === fresh.id);
          return exists
            ? prev.map((o) => (o.rawId === fresh.rawId || o.id === fresh.id ? fresh : o))
            : [fresh, ...prev];
        });
      }
      return fresh;
    } catch {
      return null;
    }
  }, [orders]);

  const cancelOrder = async (orderId, reason = 'Cancelled by customer') => {
    const target = getOrderById(orderId);
    if (!target) return { ok: false, error: 'Order not found.' };

    if (getAccessToken('customer') && target.rawId) {
      try {
        await cancelCustomerOrderApi(target.rawId, reason);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not cancel order.' };
        }
      }
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === target.id || o.rawId === target.rawId
          ? { ...o, status: 'cancelled', rejectionReason: reason }
          : o
      )
    );
    return { ok: true };
  };

  const fetchOrderInvoice = async (orderId) => {
    const target = getOrderById(orderId);
    if (getAccessToken('customer') && target?.rawId) {
      try {
        const invoice = await getOrderInvoiceApi(target.rawId);
        return { ok: true, invoice };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not load invoice.' };
        }
      }
    }
    if (!target) return { ok: false, error: 'Order not found.' };
    return {
      ok: true,
      invoice: normalizeInvoiceFromApi({
        invoiceNumber: target.invoiceNumber || `INV-${target.id}`,
        orderCode: target.id,
        orderDate: target.date,
        shop: { name: target.shopName, gstNumber: '', address: '', phone: '' },
        shippingAddress: target.address,
        items: target.items,
        subtotal: target.subtotal,
        discountTotal: target.discount,
        taxAmount: target.taxAmount || 0,
        deliveryFee: target.deliveryFee,
        totalAmount: target.total,
        payment: { payment_method: target.paymentMethod },
      }),
    };
  };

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

  const requestOrderResolution = async ({ orderId, type, reason, note = '' }) => {
    const target = getOrderById(orderId);
    if (!target || target.status !== 'delivered') {
      return { ok: false, error: 'Return or replacement can only be requested for delivered orders.' };
    }
    if (!reason || !reason.trim()) {
      return { ok: false, error: 'Please select a reason.' };
    }

    if (getAccessToken('customer') && target.rawId) {
      try {
        await requestReturnOrReplacementApi(target.rawId, {
          requestType: type,
          reason: reason.trim(),
          note: note.trim(),
        });
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not submit request.' };
        }
      }
    }

    const nextStatus = type === 'return' ? 'return_requested' : 'replace_requested';
    setOrders((prev) =>
      prev.map((order) =>
        order.id === target.id || order.rawId === target.rawId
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

  const requestProductResolution = async ({ orderId, productId, type, reason, note = '' }) => {
    const target = getOrderById(orderId);
    if (!target || !DELIVERED_EQUIVALENT_STATUSES.has(target.status)) {
      return { ok: false, error: 'Product return or replacement is only available after delivery.' };
    }
    if (!reason || !reason.trim()) {
      return { ok: false, error: 'Please select a reason.' };
    }

    const matchedItem = target.items.find((i) => i.productId === productId || i.shopProductId === productId);
    if (getAccessToken('customer') && target.rawId) {
      try {
        await requestReturnOrReplacementApi(target.rawId, {
          orderItemId: matchedItem?.orderItemId || null,
          requestType: type,
          reason: reason.trim(),
          note: note.trim(),
        });
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not submit item request.' };
        }
      }
    }

    const nextStatus = type === 'return' ? 'return_requested' : 'replace_requested';
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== target.id && order.rawId !== target.rawId) return order;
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
        order.items.forEach((item) => {
          if (item.productId) set.add(item.productId);
          if (item.masterProductId) set.add(item.masterProductId);
        });
      }
    });
    return set;
  }, [orders]);

  const canRateProduct = (productId) => purchasedProductIds.has(productId);

  const submitProductRating = async ({
    productId,
    masterProductId: explicitMasterId = '',
    orderId: explicitOrderId = '',
    rating,
    comment,
  }) => {
    if (!canRateProduct(productId)) {
      return { ok: false, error: 'You can only rate products from delivered orders.' };
    }

    if (getAccessToken('customer')) {
      const deliveredOrder = orders.find(
        (o) =>
          (explicitOrderId ? o.rawId === explicitOrderId || o.id === explicitOrderId : true) &&
          DELIVERED_EQUIVALENT_STATUSES.has(o.status) &&
          o.items.some(
            (i) => i.productId === productId || i.masterProductId === productId
          )
      );
      const matchedItem = deliveredOrder?.items.find(
        (i) => i.productId === productId || i.masterProductId === productId
      );
      const resolvedOrderId = deliveredOrder?.rawId || explicitOrderId;
      const resolvedMasterId = explicitMasterId || matchedItem?.masterProductId;

      if (resolvedOrderId && resolvedMasterId) {
        try {
          await ratePurchasedProductApi({
            orderId: resolvedOrderId,
            masterProductId: resolvedMasterId,
            rating: Number(rating),
            comment: (comment || '').trim(),
          });
        } catch (err) {
          if (!err?.isNetworkUnavailable) {
            return { ok: false, error: err?.message || 'Could not submit product rating.' };
          }
        }
      }
    }

    const entry = {
      productId,
      rating: Number(rating),
      comment: (comment || '').trim(),
      date: new Date().toISOString().slice(0, 10),
      author: customer.name || 'Verified Customer',
    };

    setRatings((prev) => {
      const filtered = prev.filter(
        (r) => !(r.productId === productId && r.author === entry.author)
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

  const requestOutOfStockNotify = async (product, pincode = '') => {
    if (!product) return null;
    const existing = customerNotifications.find(
      (n) => n.type === 'out_of_stock' && n.productId === product.id
    );
    if (existing) {
      return existing;
    }

    if (getAccessToken('customer')) {
      try {
        await notifyOutOfStockApi(product.id, pincode || customer.defaultPincode || '411001');
        await syncBackendNotifications();
      } catch {
        // Fallback to local notification card
      }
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
        validateCouponCode,
        placeOrder,
        refreshOrders,
        getOrderById,
        fetchOrderDetail,
        cancelOrder,
        fetchOrderInvoice,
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
