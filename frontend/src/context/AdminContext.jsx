'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createAdminProductApi,
  deleteAdminProductApi,
  deletePincodeNeighborApi,
  deleteProductPincodeRuleApi,
  getAdminCustomersApi,
  getAdminMarginsApi,
  getAdminOrdersApi,
  getAdminProductsApi,
  getAdminRequestsApi,
  getAdminRevenueReportApi,
  getAdminStockApi,
  getPincodeNeighborsApi,
  markOrderSettlementPaidApi,
  notifyShopLowStockApi,
  resolvePermissionApi,
  resolveProductRequestApi,
  saveAdminMarginApi,
  savePincodeNeighborApi,
  setProductPincodeRuleApi,
  updateAdminCustomerStatusApi,
  updateAdminProductApi,
} from '../apiService/adminApi';
import { ApiError, clearAccessToken, getAccessToken } from '../apiService/apiClient';
import { changePasswordApi, loginApi, logoutApi, updateProfileApi } from '../apiService/authApi';
import { ADMIN_CATEGORY_OPTIONS } from '../constants/categories';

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
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminHydrated, setAdminHydrated] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage?.getItem(ADMIN_AUTH_KEY) === 'true') {
        setIsAdminAuthenticated(true);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setAdminHydrated(true);
    }
  }, []);

  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [permissionRequests, setPermissionRequests] = useState([]);
  const [rawInventory, setRawInventory] = useState([]);
  const [dismissedAlertIds, setDismissedAlertIds] = useState([]);
  const [sentAlertInventoryIds, setSentAlertInventoryIds] = useState([]);
  const [orders, setOrders] = useState([]);
  const [margins, setMargins] = useState(DEFAULT_MARGINS);
  const [categoryMargins, setCategoryMargins] = useState({});
  const [revenueReport, setRevenueReport] = useState([]);
  const [pincodeNeighbors, setPincodeNeighbors] = useState([]);
  const [customers, setCustomers] = useState([]);

  const categoryOptions = useMemo(() => {
    if (categories.length > 0) {
      return categories.map((cat) => ({ label: cat.name, value: cat.name, id: cat.category_id }));
    }
    return ADMIN_CATEGORY_OPTIONS;
  }, [categories]);

  const resolveCategoryId = useCallback(
    (categoryNameOrId) => {
      if (!categoryNameOrId) return '';
      const matched = categories.find(
        (cat) =>
          cat.category_id === categoryNameOrId ||
          cat.name.toLowerCase() === String(categoryNameOrId).trim().toLowerCase()
      );
      return matched ? matched.category_id : categoryNameOrId;
    },
    [categories]
  );

  const refreshAdminData = useCallback(async () => {
    if (!getAccessToken('admin')) return;
    setAdminLoading(true);
    setAdminError('');
    try {
      const results = await Promise.allSettled([
        getAdminProductsApi(),
        getAdminRequestsApi(),
        getAdminStockApi(),
        getAdminOrdersApi(),
        getAdminMarginsApi(),
        getAdminRevenueReportApi(),
        getPincodeNeighborsApi(),
        getAdminCustomersApi(),
      ]);

      const [
        productsRes,
        requestsRes,
        stockRes,
        ordersRes,
        marginsRes,
        revenueRes,
        neighborsRes,
        customersRes,
      ] = results;

      if (productsRes.status === 'fulfilled') {
        setCategories(productsRes.value.categories || []);
        setProducts(productsRes.value.products || []);
      }
      if (requestsRes.status === 'fulfilled') {
        setPermissionRequests(requestsRes.value || []);
      }
      if (stockRes.status === 'fulfilled') {
        setRawInventory(stockRes.value || []);
      }
      if (ordersRes.status === 'fulfilled') {
        setOrders(ordersRes.value || []);
      }
      if (marginsRes.status === 'fulfilled') {
        if (marginsRes.value.globalMargin) {
          setMargins(marginsRes.value.globalMargin);
        }
        setCategoryMargins(marginsRes.value.categoryMargins || {});
      }
      if (revenueRes.status === 'fulfilled') {
        setRevenueReport(revenueRes.value || []);
      }
      if (neighborsRes.status === 'fulfilled') {
        setPincodeNeighbors(neighborsRes.value || []);
      }
      if (customersRes.status === 'fulfilled') {
        setCustomers(customersRes.value || []);
      }

      const firstError = results.find(
        (r) => r.status === 'rejected' && !r.reason?.isNetworkUnavailable
      );
      if (firstError) {
        setAdminError(firstError.reason?.message || 'Failed to load some admin data.');
      }
    } finally {
      setAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdminAuthenticated && getAccessToken('admin')) {
      refreshAdminData();
    }
  }, [isAdminAuthenticated, refreshAdminData]);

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
    setAdminError('');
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

  const syncProductPincodeRules = async (
    productId,
    prevAllowed = [],
    prevRestricted = [],
    nextAllowed = [],
    nextRestricted = []
  ) => {
    const nextAllowedSet = new Set(nextAllowed);
    const nextRestrictedSet = new Set(nextRestricted);
    const removedPins = [...prevAllowed, ...prevRestricted].filter(
      (pin) => !nextAllowedSet.has(pin) && !nextRestrictedSet.has(pin)
    );

    await Promise.all([
      ...nextAllowed.map((pincode) =>
        setProductPincodeRuleApi(productId, { pincode, accessType: 'allowed' })
      ),
      ...nextRestricted.map((pincode) =>
        setProductPincodeRuleApi(productId, { pincode, accessType: 'blocked' })
      ),
      ...removedPins.map((pincode) => deleteProductPincodeRuleApi(productId, pincode)),
    ]);
  };

  const addProduct = async ({
    name,
    category,
    unit = '1 kg',
    mrp,
    threshold = 10,
    description = '',
    imageUrl = '',
    allowedPincodes = [],
    restrictedPincodes = [],
  }) => {
    if (getAccessToken('admin')) {
      try {
        const categoryId = resolveCategoryId(category);
        const created = await createAdminProductApi({
          categoryId,
          name: name.trim(),
          unit: unit.trim() || '1 kg',
          mrp: Number(mrp),
          threshold: Number(threshold),
          description,
          imageUrl,
        });
        if (allowedPincodes.length > 0 || restrictedPincodes.length > 0) {
          await syncProductPincodeRules(
            created.id,
            [],
            [],
            allowedPincodes,
            restrictedPincodes
          );
        }
        const enriched = {
          ...created,
          category: created.category || category.trim(),
          allowedPincodes,
          restrictedPincodes,
        };
        setProducts((prev) => [enriched, ...prev]);
        return { ok: true, product: enriched };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not create product.' };
        }
      }
    }

    const entry = {
      id: `mp-${Date.now()}`,
      name: name.trim(),
      category: category.trim(),
      unit: unit.trim() || '1 kg',
      mrp: Number(mrp),
      threshold: Number(threshold),
      status: 'active',
      allowedPincodes,
      restrictedPincodes,
    };
    setProducts((prev) => [entry, ...prev]);
    return { ok: true, product: entry };
  };

  const updateProduct = async (id, updates) => {
    const existing = products.find((item) => item.id === id);

    if (getAccessToken('admin')) {
      try {
        const categoryId = updates.category ? resolveCategoryId(updates.category) : undefined;
        const updated = await updateAdminProductApi(id, {
          ...(categoryId ? { categoryId } : {}),
          ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
          ...(updates.unit !== undefined ? { unit: updates.unit.trim() } : {}),
          ...(updates.mrp !== undefined ? { mrp: Number(updates.mrp) } : {}),
          ...(updates.threshold !== undefined ? { threshold: Number(updates.threshold) } : {}),
          ...(updates.description !== undefined ? { description: updates.description } : {}),
          ...(updates.imageUrl !== undefined ? { imageUrl: updates.imageUrl } : {}),
          ...(updates.status !== undefined ? { status: updates.status } : {}),
        });

        if (updates.allowedPincodes !== undefined || updates.restrictedPincodes !== undefined) {
          await syncProductPincodeRules(
            id,
            existing?.allowedPincodes || [],
            existing?.restrictedPincodes || [],
            updates.allowedPincodes ?? existing?.allowedPincodes ?? [],
            updates.restrictedPincodes ?? existing?.restrictedPincodes ?? []
          );
        }

        const merged = {
          ...updated,
          category: updated.category || updates.category || existing?.category || '',
          allowedPincodes: updates.allowedPincodes ?? updated.allowedPincodes ?? [],
          restrictedPincodes: updates.restrictedPincodes ?? updated.restrictedPincodes ?? [],
        };
        setProducts((prev) => prev.map((item) => (item.id === id ? merged : item)));
        return { ok: true, product: merged };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update product.' };
        }
      }
    }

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
    return { ok: true };
  };

  const setProductPincodeAccess = async ({ productId, pincode, action }) => {
    const cleaned = String(pincode || '').trim();
    if (!/^\d{6}$/.test(cleaned)) {
      return { ok: false, error: 'Enter a valid 6-digit pincode.' };
    }

    if (getAccessToken('admin')) {
      try {
        if (action === 'allow') {
          await setProductPincodeRuleApi(productId, { pincode: cleaned, accessType: 'allowed' });
        } else if (action === 'restrict') {
          await setProductPincodeRuleApi(productId, { pincode: cleaned, accessType: 'blocked' });
        } else {
          await deleteProductPincodeRuleApi(productId, cleaned);
        }
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update pincode rule.' };
        }
      }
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

  const removeProduct = async (id) => {
    if (getAccessToken('admin')) {
      try {
        await deleteAdminProductApi(id);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not delete product.' };
        }
      }
    }
    setProducts((prev) => prev.filter((item) => item.id !== id));
    return { ok: true };
  };

  const resolvePermissionRequest = async (id, status) => {
    const target = permissionRequests.find((req) => req.id === id);

    if (getAccessToken('admin')) {
      try {
        if (target?.requestKind === 'product_request') {
          await resolveProductRequestApi(id, status);
          if (status === 'approved') {
            const catalogRes = await getAdminProductsApi();
            setCategories(catalogRes.categories || []);
            setProducts(catalogRes.products || []);
          }
        } else {
          await resolvePermissionApi(id, status);
        }
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not review request.' };
        }
      }
    }

    setPermissionRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status } : req))
    );
    return { ok: true };
  };

  const addPincodeNeighbor = async ({
    sourcePincode,
    nearestPincode,
    distanceKm = 2.5,
    priorityRank = 1,
  }) => {
    const src = String(sourcePincode || '').trim();
    const dst = String(nearestPincode || '').trim();
    if (!/^\d{6}$/.test(src) || !/^\d{6}$/.test(dst)) {
      return { ok: false, error: 'Both source and nearest pincodes must be 6 digits.' };
    }
    if (src === dst) {
      return { ok: false, error: 'Source and nearest pincodes cannot be the same.' };
    }

    if (getAccessToken('admin')) {
      try {
        const saved = await savePincodeNeighborApi({
          sourcePincode: src,
          nearestPincode: dst,
          distanceKm: Number(distanceKm || 2.5),
          priorityRank: Number(priorityRank || 1),
        });
        setPincodeNeighbors((prev) => {
          const rest = prev.filter(
            (n) => !(n.source_pincode === src && n.nearest_pincode === dst)
          );
          return [saved, ...rest];
        });
        return { ok: true, neighbor: saved };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not save neighbor pincode.' };
        }
      }
    }

    const localEntry = {
      pincode_neighbors_id: `pn-${Date.now()}`,
      source_pincode: src,
      nearest_pincode: dst,
      distance_km: Number(distanceKm || 2.5),
      priority_rank: Number(priorityRank || 1),
    };
    setPincodeNeighbors((prev) => [localEntry, ...prev]);
    return { ok: true, neighbor: localEntry };
  };

  const removePincodeNeighbor = async (id) => {
    if (getAccessToken('admin')) {
      try {
        await deletePincodeNeighborApi(id);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not remove neighbor mapping.' };
        }
      }
    }
    setPincodeNeighbors((prev) =>
      prev.filter((item) => (item.pincode_neighbors_id || item.id) !== id)
    );
    return { ok: true };
  };

  const sendLowStockAlertToShop = async ({
    inventoryId,
    shopId,
    shopName,
    product,
    stock,
    threshold,
  }) => {
    if (getAccessToken('admin') && shopId) {
      try {
        await notifyShopLowStockApi({
          shopId,
          productName: product,
          stock: Number(stock),
          threshold: Number(threshold),
        });
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not send alert to shopkeeper.' };
        }
      }
    }
    if (inventoryId) {
      setSentAlertInventoryIds((prev) =>
        prev.includes(inventoryId) ? prev : [...prev, inventoryId]
      );
    }
    return { ok: true, shopName, product };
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
          shopId: item.shopId || '',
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

  const salesEntries = useMemo(() => {
    return orders.map((order) => ({
      id: order.rawId || order.id,
      shopId: order.shopId,
      shopName: order.shopName,
      date: order.date || String(order.createdAt || '').slice(0, 10),
      ordersCount: 1,
      grossSales: Number(order.total || 0),
      platformMargin: Number(order.platformMargin || 0),
      shopkeeperNet: Number(order.shopkeeperPayout || 0),
      deliveryMargin: Number(order.deliveryPayout || 0),
    }));
  }, [orders]);

  const updateMargins = async ({ platformPercent, shopkeeperPercent, deliveryPercent }) => {
    const p = Number(platformPercent);
    const s = Number(shopkeeperPercent);
    const d = Number(deliveryPercent);

    if (p < 0 || s < 0 || d < 0 || p + s + d !== 100) {
      return { ok: false, error: 'Commission percentages must be non-negative and total 100%.' };
    }

    if (getAccessToken('admin')) {
      try {
        await saveAdminMarginApi({
          categoryId: null,
          platformPercent: p,
          shopkeeperPercent: s,
          deliveryPercent: d,
        });
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not save margin rules.' };
        }
      }
    }

    setMargins({
      platformPercent: p,
      shopkeeperPercent: s,
      deliveryPercent: d,
    });
    return { ok: true };
  };

  const updateCategoryMargin = async ({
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

    if (getAccessToken('admin')) {
      try {
        const categoryId = resolveCategoryId(category);
        await saveAdminMarginApi({
          categoryId,
          platformPercent: p,
          shopkeeperPercent: s,
          deliveryPercent: d,
        });
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not save category margin.' };
        }
      }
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

  const fetchRevenueReport = useCallback(async ({ from = '', to = '', shopId = '' } = {}) => {
    if (!getAccessToken('admin')) return { ok: true, report: [] };
    try {
      const report = await getAdminRevenueReportApi({ from, to, shopId });
      setRevenueReport(report);
      return { ok: true, report };
    } catch (err) {
      return { ok: false, error: err?.message || 'Could not fetch revenue report.' };
    }
  }, []);

  const markSettlementPaid = async (orderId) => {
    if (getAccessToken('admin')) {
      try {
        await markOrderSettlementPaidApi(orderId);
        setOrders((prev) =>
          prev.map((o) =>
            o.rawId === orderId || o.id === orderId ? { ...o, settlementStatus: 'paid' } : o
          )
        );
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err?.message || 'Could not mark settlement paid.' };
      }
    }
    return { ok: true };
  };

  const toggleCustomerAccountStatus = async (userId, isActive) => {
    if (getAccessToken('admin')) {
      try {
        await updateAdminCustomerStatusApi(userId, isActive);
        setCustomers((prev) =>
          prev.map((c) => (c.user_id === userId ? { ...c, is_active: Boolean(isActive) } : c))
        );
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err?.message || 'Could not update customer status.' };
      }
    }
    return { ok: true };
  };

  return (
    <AdminContext.Provider
      value={{
        adminUser,
        isAdminAuthenticated,
        adminHydrated,
        adminLoading,
        adminError,
        refreshAdminData,
        loginAdmin,
        loginAdminWithBackend,
        logoutAdmin,
        updateAdminProfile,
        changeAdminPassword,
        categories,
        categoryOptions,
        products,
        addProduct,
        updateProduct,
        removeProduct,
        setProductPincodeAccess,
        pincodeNeighbors,
        addPincodeNeighbor,
        removePincodeNeighbor,
        permissionRequests,
        resolvePermissionRequest,
        inventory,
        lowStockAlerts,
        dismissLowStockAlert,
        sentAlertInventoryIds,
        sendLowStockAlertToShop,
        orders,
        margins,
        updateMargins,
        categoryMargins,
        updateCategoryMargin,
        salesEntries,
        revenueReport,
        fetchRevenueReport,
        markSettlementPaid,
        customers,
        toggleCustomerAccountStatus,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
