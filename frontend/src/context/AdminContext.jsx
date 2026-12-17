'use client';

import { createContext, useContext, useMemo, useState } from 'react';
import { ApiError, clearAccessToken, getAccessToken } from '../api/apiClient';
import { changePasswordApi, loginApi, logoutApi, updateProfileApi } from '../api/authApi';

const EMPTY_ADMIN_ACCOUNT = {
  id: '',
  name: '',
  username: '',
  email: '',
  phone: '',
  address: '',
  photoUrl: '',
  notificationsEnabled: true,
};

const DEFAULT_MARGINS = {
  platformPercent: 10,
  shopkeeperPercent: 80,
  deliveryPercent: 10,
};

const AdminContext = createContext(null);

export function getStockStatus(stock, threshold = 8) {
  if (stock <= 0) return 'out_of_stock';
  if (stock <= threshold) return 'low_stock';
  return 'in_stock';
}

export function calculateMarginSplit(amount, margins) {
  const numericAmount = Number(amount) || 0;
  const platformAmount = Number(((numericAmount * margins.platformPercent) / 100).toFixed(2));
  const deliveryAmount = Number(((numericAmount * margins.deliveryPercent) / 100).toFixed(2));
  const shopkeeperAmount = Number(
    (numericAmount - platformAmount - deliveryAmount).toFixed(2)
  );

  return {
    grossAmount: numericAmount,
    platformAmount,
    shopkeeperAmount,
    deliveryAmount,
  };
}

export function getProductAccessStatus(product) {
  return (product?.restrictedPincodes?.length || 0) > 0 ? 'restricted' : 'allowed';
}

const ADMIN_AUTH_KEY = 'freshcart-admin-auth';

export function AdminProvider({ children }) {
  const [adminUser, setAdminUser] = useState(EMPTY_ADMIN_ACCOUNT);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.sessionStorage?.getItem(ADMIN_AUTH_KEY) === 'true';
  });

  const [products, setProducts] = useState([]);
  const [permissionRequests, setPermissionRequests] = useState([]);
  const [rawInventory] = useState([]);
  const [dismissedAlertIds, setDismissedAlertIds] = useState([]);
  const [orders] = useState([]);
  const [margins, setMargins] = useState(DEFAULT_MARGINS);
  const [categoryMargins, setCategoryMargins] = useState({});
  const [salesEntries] = useState([]);

  const loginAdmin = ({ email, name, username, phone, address, photoUrl }) => {
    setAdminUser((prev) => ({
      ...prev,
      name: name || prev.name,
      username: username || prev.username,
      email: email || prev.email,
      phone: phone || prev.phone,
      address: address || prev.address,
      photoUrl: photoUrl ?? prev.photoUrl,
    }));
    setIsAdminAuthenticated(true);
    try {
      window.sessionStorage?.setItem(ADMIN_AUTH_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const loginAdminWithBackend = async ({ identifier, email, password }) => {
    const loginId = (identifier || email || '').trim();
    try {
      const data = await loginApi({ identifier: loginId, password, role: 'admin' });
      if (data?.user?.role !== 'admin') {
        clearAccessToken('admin');
        throw new ApiError('Access denied: this account does not have Admin role.', 403, 'FORBIDDEN_ROLE');
      }
      loginAdmin({
        email: data.user.email,
        name: data.user.fullname,
        username: data.user.username,
        phone: data.user.phone,
        address: data.user.address,
        photoUrl: data.user.photo,
      });
      return { ok: true, mode: 'backend' };
    } catch (err) {
      if (err?.isNetworkUnavailable) {
        loginAdmin({ email: loginId });
        return { ok: true, mode: 'mock' };
      }
      throw err;
    }
  };

  const logoutAdmin = () => {
    logoutApi('admin');
    setIsAdminAuthenticated(false);
    try {
      window.sessionStorage?.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const updateAdminProfile = (updates) => {
    setAdminUser((prev) => ({ ...prev, ...updates }));
    if (getAccessToken('admin')) {
      updateProfileApi(
        {
          fullname: updates.name,
          phone: updates.phone,
          address: updates.address,
          photo: updates.photoUrl,
          notificationStatus: updates.notificationsEnabled,
        },
        'admin'
      ).catch(() => {});
    }
  };

  const changeAdminPassword = async ({ currentPassword, newPassword }) => {
    if (!getAccessToken('admin')) return { ok: true, mode: 'mock' };
    await changePasswordApi({ currentPassword, newPassword }, 'admin');
    return { ok: true, mode: 'backend' };
  };

  const addProduct = ({
    name,
    category,
    unit = '1 unit',
    mrp,
    threshold = 10,
    allowedPincodes = [],
    restrictedPincodes = [],
  }) => {
    const entry = {
      id: `mp-${Date.now()}`,
      name: name.trim(),
      category: category.trim(),
      unit: unit.trim(),
      mrp: Number(mrp),
      threshold: Number(threshold),
      status: 'active',
      allowedPincodes,
      restrictedPincodes,
    };
    setProducts((prev) => [entry, ...prev]);
    return entry;
  };

  const updateProduct = (id, updates) => {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...updates,
              mrp: Number(updates.mrp ?? item.mrp),
              threshold: Number(updates.threshold ?? item.threshold ?? 8),
            }
          : item
      )
    );
  };

  const setProductPincodeAccess = ({ productId, pincode, action }) => {
    const cleaned = String(pincode || '').trim();
    if (!/^\d{6}$/.test(cleaned)) {
      return { ok: false, error: 'Enter a valid 6-digit pincode.' };
    }

    setProducts((prev) =>
      prev.map((item) => {
        if (item.id !== productId) return item;
        const currentAllowed = item.allowedPincodes || [];
        const currentRestricted = item.restrictedPincodes || [];

        if (action === 'allow') {
          return {
            ...item,
            allowedPincodes: currentAllowed.includes(cleaned)
              ? currentAllowed
              : [...currentAllowed, cleaned],
            restrictedPincodes: currentRestricted.filter((pin) => pin !== cleaned),
          };
        }

        if (action === 'restrict') {
          return {
            ...item,
            restrictedPincodes: currentRestricted.includes(cleaned)
              ? currentRestricted
              : [...currentRestricted, cleaned],
            allowedPincodes: currentAllowed.filter((pin) => pin !== cleaned),
          };
        }

        return {
          ...item,
          allowedPincodes: currentAllowed.filter((pin) => pin !== cleaned),
          restrictedPincodes: currentRestricted.filter((pin) => pin !== cleaned),
        };
      })
    );

    return { ok: true };
  };

  const removeProduct = (id) => {
    setProducts((prev) => prev.filter((item) => item.id !== id));
  };

  const resolvePermissionRequest = (id, status) => {
    setPermissionRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status } : req))
    );
  };

  const inventory = useMemo(() => {
    const thresholdByProduct = new Map(
      products.map((p) => [p.name.toLowerCase(), p.threshold])
    );
    return rawInventory.map((item) => {
      const configuredThreshold = thresholdByProduct.get(item.product.toLowerCase());
      return {
        ...item,
        threshold:
          typeof configuredThreshold === 'number'
            ? configuredThreshold
            : item.threshold,
      };
    });
  }, [rawInventory, products]);

  const lowStockAlerts = useMemo(() => {
    return inventory
      .filter((item) => item.stock <= item.threshold)
      .map((item) => {
        const alertId = `alert-${item.id}`;
        const status = getStockStatus(item.stock, item.threshold);
        return {
          id: alertId,
          inventoryId: item.id,
          shopName: item.shopName,
          product: item.product,
          stock: item.stock,
          threshold: item.threshold,
          status,
          variant: status === 'out_of_stock' ? 'danger' : 'warning',
          title:
            status === 'out_of_stock'
              ? `Out of Stock — ${item.shopName}`
              : `Low Stock Alert — ${item.shopName}`,
          message: `${item.product} has ${item.stock} units remaining (threshold: ${item.threshold}).`,
        };
      })
      .filter((alert) => !dismissedAlertIds.includes(alert.id));
  }, [inventory, dismissedAlertIds]);

  const dismissLowStockAlert = (alertId) => {
    setDismissedAlertIds((prev) =>
      prev.includes(alertId) ? prev : [...prev, alertId]
    );
  };

  const updateMargins = ({ platformPercent, shopkeeperPercent, deliveryPercent }) => {
    const p = Number(platformPercent);
    const s = Number(shopkeeperPercent);
    const d = Number(deliveryPercent);

    if (p < 0 || s < 0 || d < 0 || p + s + d !== 100) {
      return { ok: false, error: 'Commission percentages must be non-negative and total 100%.' };
    }

    setMargins({
      platformPercent: p,
      shopkeeperPercent: s,
      deliveryPercent: d,
    });
    return { ok: true };
  };

  const updateCategoryMargin = ({
    category,
    platformPercent,
    shopkeeperPercent,
    deliveryPercent,
  }) => {
    const p = Number(platformPercent);
    const s = Number(shopkeeperPercent);
    const d = Number(deliveryPercent);

    if (!category || p < 0 || s < 0 || d < 0 || p + s + d !== 100) {
      return {
        ok: false,
        error: 'Category commission percentages must be non-negative and total 100%.',
      };
    }

    setCategoryMargins((prev) => ({
      ...prev,
      [category]: {
        platformPercent: p,
        shopkeeperPercent: s,
        deliveryPercent: d,
      },
    }));
    return { ok: true };
  };

  return (
    <AdminContext.Provider
      value={{
        adminUser,
        isAdminAuthenticated,
        loginAdmin,
        loginAdminWithBackend,
        logoutAdmin,
        updateAdminProfile,
        changeAdminPassword,
        products,
        addProduct,
        updateProduct,
        removeProduct,
        setProductPincodeAccess,
        permissionRequests,
        resolvePermissionRequest,
        inventory,
        lowStockAlerts,
        dismissLowStockAlert,
        orders,
        margins,
        updateMargins,
        categoryMargins,
        updateCategoryMargin,
        salesEntries,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
