'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getAccessToken } from '../api/apiClient';
import { changePasswordApi, getProfileApi, updateProfileApi } from '../api/authApi';
import {
  acceptShopOrderApi,
  addShopProductApi,
  aggregateSalesHistoryFromOrders,
  deleteShopProductApi,
  deleteShopNotificationApi,
  getShopCommonCatalogApi,
  getShopNotificationsApi,
  getShopOrdersApi,
  getShopProductRequestsApi,
  getShopProductsApi,
  getShopProfileApi,
  getShopSalesReportApi,
  mapShopProfileFromApi,
  markShopNotificationReadApi,
  receiveShopReturnApi,
  rejectShopOrderApi,
  requestSellingPermissionApi,
  submitNewProductRequestApi,
  updateShopOrderStatusApi,
  updateShopProductApi,
  updateShopProfileApi,
  uploadShopDocuments,
} from '../api/shopkeeperApi';
import { ADMIN_CATEGORY_OPTIONS } from '../constants/categories';
import { useShopkeeperAccess } from './ShopAccessContext';

const ShopkeeperContext = createContext(null);

const EMPTY_SHOP_PROFILE = {
  shopId: '',
  shopName: '',
  ownerName: '',
  username: '',
  email: '',
  phone: '',
  gstNumber: '',
  fssaiLicence: '',
  address: '',
  city: '',
  pincode: '',
  operatingHours: '',
  photoName: '',
  photoUrl: '',
  documentName: '',
  availability: 'active',
  verificationStatus: 'pending',
  notificationsEnabled: true,
};

export function getShopItemStockStatus(stock, threshold = 5) {
  if (stock <= 0) return 'out_of_stock';
  if (stock <= threshold) return 'low_stock';
  return 'in_stock';
}

export function ShopkeeperProvider({ children }) {
  const shopAccess = useShopkeeperAccess();
  const isShopApproved = Boolean(shopAccess?.isShopkeeperApproved);

  const [shopLoading, setShopLoading] = useState(false);
  const [shopError, setShopError] = useState('');
  const [shopProfile, setShopProfile] = useState(EMPTY_SHOP_PROFILE);
  const [categories, setCategories] = useState([]);
  const [commonCatalog, setCommonCatalog] = useState([]);
  const [myProducts, setMyProducts] = useState([]);
  const [productRequests, setProductRequests] = useState([]);
  const [orders, setOrders] = useState([]);
  const [returnedOrders, setReturnedOrders] = useState([]);
  const [shopNotifications, setShopNotifications] = useState([]);
  const [reportOrdersOverride, setReportOrdersOverride] = useState(null);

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

  const refreshShopkeeperData = useCallback(async () => {
    if (!getAccessToken('shopkeeper')) return;
    setShopLoading(true);
    setShopError('');
    try {
      const results = await Promise.allSettled([
        getShopProfileApi(),
        getProfileApi('shopkeeper'),
        getShopCommonCatalogApi(),
        getShopProductRequestsApi(),
        getShopProductsApi(),
        getShopOrdersApi(),
        getShopOrdersApi('returned'),
        getShopNotificationsApi(),
      ]);

      const [
        shopRes,
        authRes,
        catalogRes,
        reqRes,
        myProductsRes,
        ordersRes,
        returnsRes,
        notifRes,
      ] = results;

      if (shopRes.status === 'fulfilled' || authRes.status === 'fulfilled') {
        const mappedProfile = mapShopProfileFromApi(
          shopRes.status === 'fulfilled' ? shopRes.value : null,
          authRes.status === 'fulfilled' ? authRes.value : null
        );
        if (mappedProfile) {
          setShopProfile((prev) => ({ ...prev, ...mappedProfile }));
        }
      }
      if (catalogRes.status === 'fulfilled') {
        setCategories(catalogRes.value.categories || []);
        setCommonCatalog(catalogRes.value.products || []);
      }
      if (reqRes.status === 'fulfilled') {
        setProductRequests(reqRes.value || []);
      }
      if (myProductsRes.status === 'fulfilled') {
        setMyProducts(myProductsRes.value || []);
      }
      if (ordersRes.status === 'fulfilled') {
        setOrders(ordersRes.value || []);
      }
      if (returnsRes.status === 'fulfilled') {
        setReturnedOrders(returnsRes.value || []);
      }
      if (notifRes.status === 'fulfilled') {
        setShopNotifications(notifRes.value || []);
      }

      const firstError = results.find(
        (r) => r.status === 'rejected' && !r.reason?.isNetworkUnavailable
      );
      if (firstError) {
        setShopError(firstError.reason?.message || 'Could not load some shopkeeper data.');
      }
    } finally {
      setShopLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isShopApproved && getAccessToken('shopkeeper')) {
      refreshShopkeeperData();
    }
  }, [isShopApproved, refreshShopkeeperData]);

  const registerShopDetails = async (
    details,
    { photoFile, photoFiles = [], documentFile, documentFiles = [] } = {}
  ) => {
    if (getAccessToken('shopkeeper')) {
      try {
        const documents = await uploadShopDocuments({
          photoFile,
          photoFiles,
          documentFile,
          documentFiles,
          gstNumber: details.gstNumber || '',
          role: 'shopkeeper',
        });

        const updatedShop = await updateShopProfileApi({
          shopName: details.shopName,
          gstNumber: details.gstNumber,
          address: details.address,
          city: details.city,
          pincode: details.pincode,
          ...(documents.length > 0 ? { documents } : {}),
        });
        const mapped = mapShopProfileFromApi(updatedShop, null);
        setShopProfile((prev) => ({
          ...prev,
          ...mapped,
          photoName: details.photoName || prev.photoName,
          documentName: details.documentName || prev.documentName,
        }));
        return { ok: true };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update registration details.' };
        }
      }
    }

    setShopProfile((prev) => ({
      ...prev,
      ...details,
      verificationStatus: 'pending',
    }));
    return { ok: true };
  };

  const updateShopProfile = async (updates) => {
    setShopProfile((prev) => ({ ...prev, ...updates }));

    if (getAccessToken('shopkeeper')) {
      try {
        const tasks = [];
        const hasAuthFields =
          updates.ownerName !== undefined ||
          updates.phone !== undefined ||
          updates.address !== undefined ||
          updates.photoUrl !== undefined ||
          updates.notificationsEnabled !== undefined;

        if (hasAuthFields) {
          tasks.push(
            updateProfileApi(
              {
                ...(updates.ownerName !== undefined ? { fullname: updates.ownerName } : {}),
                ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
                ...(updates.address !== undefined ? { address: updates.address } : {}),
                ...(updates.photoUrl !== undefined ? { photo: updates.photoUrl } : {}),
                ...(updates.notificationsEnabled !== undefined
                  ? { notificationStatus: updates.notificationsEnabled }
                  : {}),
              },
              'shopkeeper'
            )
          );
        }

        const hasShopFields =
          updates.shopName !== undefined ||
          updates.operatingHours !== undefined ||
          updates.availability !== undefined ||
          updates.phone !== undefined ||
          updates.address !== undefined;

        if (hasShopFields) {
          tasks.push(
            updateShopProfileApi({
              ...(updates.shopName !== undefined ? { shopName: updates.shopName } : {}),
              ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
              ...(updates.address !== undefined ? { address: updates.address } : {}),
              ...(updates.operatingHours !== undefined
                ? {
                    openingHours:
                      typeof updates.operatingHours === 'string'
                        ? { label: updates.operatingHours }
                        : updates.operatingHours,
                  }
                : {}),
              ...(updates.availability !== undefined
                ? { isAcceptingOrders: updates.availability === 'active' }
                : {}),
            })
          );
        }

        await Promise.all(tasks);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update profile.' };
        }
      }
    }
    return { ok: true };
  };

  const changeShopPassword = async ({ currentPassword, newPassword }) => {
    if (!getAccessToken('shopkeeper')) return { ok: true, mode: 'mock' };
    await changePasswordApi({ currentPassword, newPassword }, 'shopkeeper');
    return { ok: true, mode: 'backend' };
  };

  const acceptCatalogProduct = async (catalogItem) => {
    const alreadyAdded = myProducts.some(
      (item) => item.catalogId === catalogItem.id || item.name === catalogItem.name
    );
    if (alreadyAdded) {
      return { ok: false, error: `${catalogItem.name} is already in My Products.` };
    }

    if (getAccessToken('shopkeeper')) {
      try {
        const created = await addShopProductApi({
          masterProductsId: catalogItem.id,
          quantity: catalogItem.unit || '1 kg',
          mrp: Number(catalogItem.mrp),
          discount: 0,
          stock: 10,
          minStock: Number(catalogItem.threshold ?? 5),
        });
        setMyProducts((prev) => [created, ...prev]);
        return { ok: true, product: created };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not add product to store.' };
        }
      }
    }

    const newProduct = {
      id: `sp-${Date.now()}`,
      catalogId: catalogItem.id,
      name: catalogItem.name,
      category: catalogItem.category,
      unit: catalogItem.unit,
      mrp: catalogItem.mrp,
      sellingPrice: catalogItem.mrp,
      discountPercent: 0,
      stock: 10,
      reservedStock: 0,
      threshold: 5,
      active: true,
    };

    setMyProducts((prev) => [newProduct, ...prev]);
    return { ok: true, product: newProduct };
  };

  const requestCatalogPermission = async (masterProductId) => {
    if (getAccessToken('shopkeeper')) {
      try {
        const perm = await requestSellingPermissionApi(masterProductId);
        setCommonCatalog((prev) =>
          prev.map((item) =>
            item.id === masterProductId
              ? { ...item, permissionId: perm?.id || item.permissionId, permissionStatus: perm?.status || 'pending' }
              : item
          )
        );
        return { ok: true, permission: perm };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not request selling permission.' };
        }
      }
    }
    setCommonCatalog((prev) =>
      prev.map((item) =>
        item.id === masterProductId ? { ...item, permissionStatus: 'pending' } : item
      )
    );
    return { ok: true };
  };

  const submitProductRequest = async ({ productName, category, unit, proposedMrp, notes }) => {
    if (getAccessToken('shopkeeper')) {
      try {
        const categoryId = resolveCategoryId(category);
        const created = await submitNewProductRequestApi({
          productName: productName.trim(),
          categoryId,
          unitLabel: unit.trim(),
          proposedMrp: Number(proposedMrp),
          notes: (notes || '').trim(),
        });
        const entry = {
          ...created,
          category: created.category || category.trim(),
        };
        setProductRequests((prev) => [entry, ...prev]);
        return { ok: true, request: entry };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not submit product request.' };
        }
      }
    }

    const entry = {
      id: `sreq-${Date.now()}`,
      productName: productName.trim(),
      category: category.trim(),
      unit: unit.trim(),
      proposedMrp: Number(proposedMrp),
      notes: (notes || '').trim(),
      status: 'pending',
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    setProductRequests((prev) => [entry, ...prev]);
    return { ok: true, request: entry };
  };

  const updateProductPricing = async ({ productId, sellingPrice, discountPercent, unit }) => {
    const target = myProducts.find((p) => p.id === productId);
    if (!target) return { ok: false, error: 'Product not found.' };

    const price = Number(sellingPrice);
    const discountPct = Number(discountPercent);

    if (Number.isNaN(price) || price <= 0) {
      return { ok: false, error: 'Selling price must be greater than 0.' };
    }
    if (price > target.mrp) {
      return { ok: false, error: `Selling price cannot exceed MRP (₹${target.mrp}).` };
    }
    if (Number.isNaN(discountPct) || discountPct < 0 || discountPct > 90) {
      return { ok: false, error: 'Discount must be between 0% and 90%.' };
    }

    const shopMrp = Number(target.shopMrp || target.mrp || price);
    const discountRupees = Math.max(0, Number((shopMrp - price).toFixed(2)));
    const nextUnit = unit ? unit.trim() : target.unit;

    if (getAccessToken('shopkeeper')) {
      try {
        const updated = await updateShopProductApi(productId, {
          quantity: nextUnit,
          mrp: shopMrp,
          discount: discountRupees,
        });
        setMyProducts((prev) => prev.map((item) => (item.id === productId ? updated : item)));
        return { ok: true, product: updated };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update product pricing.' };
        }
      }
    }

    setMyProducts((prev) =>
      prev.map((item) =>
        item.id === productId
          ? {
              ...item,
              sellingPrice: price,
              discountPercent: discountPct,
              unit: nextUnit,
            }
          : item
      )
    );
    return { ok: true };
  };

  const updateProductInventory = async ({ productId, stock, threshold, active }) => {
    const nextStock = Number(stock);
    const nextThreshold = Number(threshold);

    if (Number.isNaN(nextStock) || nextStock < 0) {
      return { ok: false, error: 'Stock cannot be negative.' };
    }
    if (Number.isNaN(nextThreshold) || nextThreshold < 0) {
      return { ok: false, error: 'Low-stock threshold cannot be negative.' };
    }

    if (getAccessToken('shopkeeper')) {
      try {
        const updated = await updateShopProductApi(productId, {
          stock: nextStock,
          minStock: nextThreshold,
          ...(typeof active === 'boolean' ? { isActive: active } : {}),
        });
        setMyProducts((prev) => prev.map((item) => (item.id === productId ? updated : item)));
        return { ok: true, product: updated };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update inventory.' };
        }
      }
    }

    setMyProducts((prev) =>
      prev.map((item) =>
        item.id === productId
          ? {
              ...item,
              stock: nextStock,
              threshold: nextThreshold,
              active: typeof active === 'boolean' ? active : item.active,
            }
          : item
      )
    );
    return { ok: true };
  };

  const removeMyProduct = async (productId) => {
    if (getAccessToken('shopkeeper')) {
      try {
        await deleteShopProductApi(productId);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not remove store product.' };
        }
      }
    }
    setMyProducts((prev) => prev.filter((item) => item.id !== productId));
    return { ok: true };
  };

  /**
   * Accepts a placed customer order with atomic stock reservation:
   * - Online: delegates to Postgres accept_shop_order RPC via POST /api/shopkeeper/orders/:id/accept
   * - Mock/Offline: validates stock locally preventing negative stock or double deduction.
   */
  const acceptOrder = async (orderId) => {
    const order = orders.find((o) => o.id === orderId || o.rawId === orderId);
    if (!order) {
      return { ok: false, error: 'Order not found.' };
    }
    if (order.status !== 'placed' || order.stockDeducted) {
      return {
        ok: false,
        error: `Order ${order.id} has already been processed (${order.status}); stock will not be deducted twice.`,
      };
    }

    if (getAccessToken('shopkeeper')) {
      try {
        await acceptShopOrderApi(order.rawId || order.id);
        const [freshProducts, freshOrders] = await Promise.all([
          getShopProductsApi(),
          getShopOrdersApi(),
        ]);
        setMyProducts(freshProducts);
        setOrders(freshOrders);
        return { ok: true };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not accept order.' };
        }
      }
    }

    for (const orderItem of order.items) {
      const storeItem = myProducts.find((p) => p.id === orderItem.productId);
      const available = storeItem ? storeItem.stock : 0;
      if (available < orderItem.quantity) {
        return {
          ok: false,
          error: `Cannot accept ${order.id}: insufficient stock for ${orderItem.name} (available ${available}, required ${orderItem.quantity}).`,
        };
      }
    }

    setMyProducts((prev) =>
      prev.map((storeItem) => {
        const orderedQty = order.items
          .filter((item) => item.productId === storeItem.id)
          .reduce((sum, item) => sum + item.quantity, 0);
        if (orderedQty <= 0) return storeItem;
        return {
          ...storeItem,
          stock: Math.max(0, storeItem.stock - orderedQty),
          reservedStock: (storeItem.reservedStock || 0) + orderedQty,
        };
      })
    );

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, status: 'accepted', stockDeducted: true } : o
      )
    );

    return { ok: true };
  };

  const rejectOrder = async (orderId, reason = 'Rejected by shopkeeper') => {
    const order = orders.find((o) => o.id === orderId || o.rawId === orderId);
    if (!order || order.status !== 'placed') {
      return { ok: false, error: 'Only placed orders can be rejected.' };
    }

    if (getAccessToken('shopkeeper')) {
      try {
        await rejectShopOrderApi(order.rawId || order.id, reason);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not reject order.' };
        }
      }
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, status: 'rejected', rejectionReason: reason } : o
      )
    );
    return { ok: true };
  };

  const packOrder = async (orderId) => {
    const order = orders.find((o) => o.id === orderId || o.rawId === orderId);
    if (!order || order.status !== 'accepted') {
      return { ok: false, error: 'Only accepted orders can be marked packed.' };
    }

    if (getAccessToken('shopkeeper')) {
      try {
        await updateShopOrderStatusApi(order.rawId || order.id, 'packed');
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not mark order packed.' };
        }
      }
    }

    setMyProducts((prev) =>
      prev.map((storeItem) => {
        const packedQty = order.items
          .filter((item) => item.productId === storeItem.id)
          .reduce((sum, item) => sum + item.quantity, 0);
        if (packedQty <= 0) return storeItem;
        return {
          ...storeItem,
          reservedStock: Math.max(0, (storeItem.reservedStock || 0) - packedQty),
        };
      })
    );

    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: 'packed' } : o))
    );
    return { ok: true };
  };

  const markOrderPickedUp = async (orderId) => {
    const order = orders.find((o) => o.id === orderId || o.rawId === orderId);
    if (!order || order.status !== 'packed') {
      return { ok: false, error: 'Only packed orders can be handed over for pickup.' };
    }

    if (getAccessToken('shopkeeper')) {
      try {
        await updateShopOrderStatusApi(order.rawId || order.id, 'picked_up');
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not confirm pickup.' };
        }
      }
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: 'picked_up' } : o))
    );
    return { ok: true };
  };

  const receiveReturnedOrder = async (returnId) => {
    if (getAccessToken('shopkeeper')) {
      try {
        await receiveShopReturnApi(returnId);
        const [freshProducts, freshReturns] = await Promise.all([
          getShopProductsApi(),
          getShopOrdersApi('returned'),
        ]);
        setMyProducts(freshProducts);
        setReturnedOrders(freshReturns);
        return { ok: true };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not process returned order.' };
        }
      }
    }

    setReturnedOrders((prev) =>
      prev.map((r) => (r.id === returnId ? { ...r, status: 'completed', restocked: true } : r))
    );
    return { ok: true };
  };

  const markBackendNotificationRead = async (notifId) => {
    if (getAccessToken('shopkeeper')) {
      await markShopNotificationReadApi(notifId);
    }
    setShopNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
    );
  };

  const deleteBackendNotification = async (notifId) => {
    if (getAccessToken('shopkeeper')) {
      await deleteShopNotificationApi(notifId);
    }
    setShopNotifications((prev) => prev.filter((n) => n.id !== notifId));
  };

  const fetchSalesReport = useCallback(async ({ from = '', to = '' } = {}) => {
    if (!getAccessToken('shopkeeper')) {
      setReportOrdersOverride(null);
      return { ok: true };
    }
    try {
      const reportOrders = await getShopSalesReportApi({ from, to });
      setReportOrdersOverride(reportOrders);
      return { ok: true, orders: reportOrders };
    } catch (err) {
      return { ok: false, error: err?.message || 'Could not load sales report.' };
    }
  }, []);

  const salesHistory = useMemo(
    () => aggregateSalesHistoryFromOrders(reportOrdersOverride ?? orders),
    [reportOrdersOverride, orders]
  );

  return (
    <ShopkeeperContext.Provider
      value={{
        shopLoading,
        shopError,
        refreshShopkeeperData,
        shopProfile,
        registerShopDetails,
        updateShopProfile,
        changeShopPassword,
        categories,
        categoryOptions,
        commonCatalog,
        myProducts,
        acceptCatalogProduct,
        requestCatalogPermission,
        productRequests,
        submitProductRequest,
        updateProductPricing,
        updateProductInventory,
        removeMyProduct,
        orders,
        returnedOrders,
        acceptOrder,
        rejectOrder,
        packOrder,
        markOrderPickedUp,
        receiveReturnedOrder,
        shopNotifications,
        markBackendNotificationRead,
        deleteBackendNotification,
        salesHistory,
        fetchSalesReport,
      }}
    >
      {children}
    </ShopkeeperContext.Provider>
  );
}

export function useShopkeeper() {
  return useContext(ShopkeeperContext);
}
