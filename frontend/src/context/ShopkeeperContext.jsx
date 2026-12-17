'use client';

import { createContext, useContext, useState } from 'react';

const ShopkeeperContext = createContext(null);

const EMPTY_SHOP_PROFILE = {
  shopName: '',
  ownerName: '',
  username: '',
  email: '',
  phone: '',
  gstNumber: '',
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
  const [shopProfile, setShopProfile] = useState(EMPTY_SHOP_PROFILE);
  const [commonCatalog] = useState([]);
  const [myProducts, setMyProducts] = useState([]);
  const [productRequests, setProductRequests] = useState([]);
  const [orders, setOrders] = useState([]);
  const [salesHistory] = useState([]);

  const registerShopDetails = (details) => {
    setShopProfile((prev) => ({
      ...prev,
      ...details,
      verificationStatus: 'pending',
    }));
  };

  const updateShopProfile = (updates) => {
    setShopProfile((prev) => ({ ...prev, ...updates }));
  };

  const acceptCatalogProduct = (catalogItem) => {
    const alreadyAdded = myProducts.some(
      (item) => item.catalogId === catalogItem.id || item.name === catalogItem.name
    );
    if (alreadyAdded) {
      return { ok: false, error: `${catalogItem.name} is already in My Products.` };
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

  const submitProductRequest = ({ productName, category, unit, proposedMrp, notes }) => {
    const entry = {
      id: `sreq-${Date.now()}`,
      productName: productName.trim(),
      category: category.trim(),
      unit: unit.trim(),
      proposedMrp: Number(proposedMrp),
      notes: notes.trim(),
      status: 'pending',
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    setProductRequests((prev) => [entry, ...prev]);
    return entry;
  };

  const updateProductPricing = ({ productId, sellingPrice, discountPercent, unit }) => {
    const target = myProducts.find((p) => p.id === productId);
    if (!target) return { ok: false, error: 'Product not found.' };

    const price = Number(sellingPrice);
    const discount = Number(discountPercent);

    if (Number.isNaN(price) || price <= 0) {
      return { ok: false, error: 'Selling price must be greater than 0.' };
    }
    if (price > target.mrp) {
      return { ok: false, error: `Selling price cannot exceed MRP (₹${target.mrp}).` };
    }
    if (Number.isNaN(discount) || discount < 0 || discount > 90) {
      return { ok: false, error: 'Discount must be between 0% and 90%.' };
    }

    setMyProducts((prev) =>
      prev.map((item) =>
        item.id === productId
          ? {
              ...item,
              sellingPrice: price,
              discountPercent: discount,
              unit: unit ? unit.trim() : item.unit,
            }
          : item
      )
    );
    return { ok: true };
  };

  const updateProductInventory = ({ productId, stock, threshold, active }) => {
    const nextStock = Number(stock);
    const nextThreshold = Number(threshold);

    if (Number.isNaN(nextStock) || nextStock < 0) {
      return { ok: false, error: 'Stock cannot be negative.' };
    }
    if (Number.isNaN(nextThreshold) || nextThreshold < 0) {
      return { ok: false, error: 'Low-stock threshold cannot be negative.' };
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

  /**
   * Accepts a placed customer order with atomic-style stock validation:
   * - Prevents accepting an already accepted/deducted order (no double deduction).
   * - Prevents negative inventory by verifying all items have sufficient stock before deducting.
   */
  const acceptOrder = (orderId) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) {
      return { ok: false, error: 'Order not found.' };
    }
    if (order.status !== 'placed' || order.stockDeducted) {
      return {
        ok: false,
        error: `Order ${order.id} has already been processed (${order.status}); stock will not be deducted twice.`,
      };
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
        o.id === orderId ? { ...o, status: 'accepted', stockDeducted: true } : o
      )
    );

    return { ok: true };
  };

  const rejectOrder = (orderId, reason = 'Rejected by shopkeeper') => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'placed') {
      return { ok: false, error: 'Only placed orders can be rejected.' };
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'rejected', rejectionReason: reason } : o
      )
    );
    return { ok: true };
  };

  const packOrder = (orderId) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'accepted') {
      return { ok: false, error: 'Only accepted orders can be marked packed.' };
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
      prev.map((o) => (o.id === orderId ? { ...o, status: 'packed' } : o))
    );
    return { ok: true };
  };

  const markOrderPickedUp = (orderId) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'packed') {
      return { ok: false, error: 'Only packed orders can be handed over for pickup.' };
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'picked_up' } : o))
    );
    return { ok: true };
  };

  return (
    <ShopkeeperContext.Provider
      value={{
        shopProfile,
        registerShopDetails,
        updateShopProfile,
        commonCatalog,
        myProducts,
        acceptCatalogProduct,
        productRequests,
        submitProductRequest,
        updateProductPricing,
        updateProductInventory,
        orders,
        acceptOrder,
        rejectOrder,
        packOrder,
        markOrderPickedUp,
        salesHistory,
      }}
    >
      {children}
    </ShopkeeperContext.Provider>
  );
}

export function useShopkeeper() {
  return useContext(ShopkeeperContext);
}
