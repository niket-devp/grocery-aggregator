import { createContext, useContext, useMemo, useState } from 'react';
import mockAdminData from '../data/mockAdminData.json';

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

const ADMIN_AUTH_KEY = 'freshcart-admin-auth';

export function AdminProvider({ children }) {
  const [adminUser, setAdminUser] = useState(mockAdminData.adminAccount);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.sessionStorage?.getItem(ADMIN_AUTH_KEY) === 'true';
  });

  const [products, setProducts] = useState(mockAdminData.masterProducts);
  const [permissionRequests, setPermissionRequests] = useState(
    mockAdminData.permissionRequests
  );
  const [inventory, setInventory] = useState(mockAdminData.shopInventory);
  const [dismissedAlertIds, setDismissedAlertIds] = useState([]);
  const [deliveryPartners, setDeliveryPartners] = useState(
    mockAdminData.deliveryPartners
  );
  const [orders, setOrders] = useState(mockAdminData.adminOrders);
  const [margins, setMargins] = useState(mockAdminData.margins);
  const [salesEntries] = useState(mockAdminData.salesEntries);

  const loginAdmin = ({ email, name }) => {
    setAdminUser((prev) => ({
      name: name || prev.name,
      email: email || prev.email,
    }));
    setIsAdminAuthenticated(true);
    try {
      window.sessionStorage?.setItem(ADMIN_AUTH_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const logoutAdmin = () => {
    setIsAdminAuthenticated(false);
    try {
      window.sessionStorage?.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const addProduct = ({ name, category, unit, mrp }) => {
    const entry = {
      id: `mp-${Date.now()}`,
      name: name.trim(),
      category: category.trim(),
      unit: unit.trim(),
      mrp: Number(mrp),
      status: 'active',
    };
    setProducts((prev) => [entry, ...prev]);
    return entry;
  };

  const updateProduct = (id, updates) => {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, ...updates, mrp: Number(updates.mrp ?? item.mrp) }
          : item
      )
    );
  };

  const removeProduct = (id) => {
    setProducts((prev) => prev.filter((item) => item.id !== id));
  };

  const resolvePermissionRequest = (id, status) => {
    setPermissionRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status } : req))
    );
  };

  const restockInventoryItem = (id, addedQty = 10) => {
    setInventory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, stock: item.stock + Number(addedQty) } : item
      )
    );
    setDismissedAlertIds((prev) => prev.filter((alertId) => alertId !== `alert-${id}`));
  };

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

  const reassignOrder = ({ orderId, targetShopName, reason }) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const historyEntry = {
          fromShop: order.shopName,
          toShop: targetShopName,
          reason: reason.trim() || 'Admin reassignment',
          date: new Date().toISOString().slice(0, 10),
        };
        return {
          ...order,
          shopName: targetShopName,
          status: order.status === 'rejected' ? 'placed' : order.status,
          reassignmentHistory: [...(order.reassignmentHistory || []), historyEntry],
        };
      })
    );
  };

  const assignDeliveryPartner = ({ orderId, partnerName }) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          deliveryPartner: partnerName,
          status: order.status === 'accepted' ? 'packed' : order.status,
        };
      })
    );
    setDeliveryPartners((prev) =>
      prev.map((partner) =>
        partner.name === partnerName
          ? { ...partner, activeOrders: partner.activeOrders + 1 }
          : partner
      )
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

  return (
    <AdminContext.Provider
      value={{
        adminUser,
        isAdminAuthenticated,
        loginAdmin,
        logoutAdmin,
        products,
        addProduct,
        updateProduct,
        removeProduct,
        permissionRequests,
        resolvePermissionRequest,
        inventory,
        lowStockAlerts,
        restockInventoryItem,
        dismissLowStockAlert,
        deliveryPartners,
        orders,
        reassignOrder,
        assignDeliveryPartner,
        margins,
        updateMargins,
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
