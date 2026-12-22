import {
  DELIVERED_EQUIVALENT_STATUSES,
  FREE_DELIVERY_THRESHOLD,
  GST_RATE_PERCENT,
  STANDARD_DELIVERY_FEE,
} from '../constants/orders.js';
import * as productRepo from '../repositories/product.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import * as cartRepo from '../repositories/cart.repository.js';
import * as orderRepo from '../repositories/order.repository.js';
import * as financeRepo from '../repositories/finance.repository.js';
import AppError from '../utils/AppError.js';

const PAGE_SIZE = 12;

function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function calculateTotalsFromLines(lines) {
  let itemCount = 0;
  let mrpTotal = 0;
  let subtotal = 0;

  lines.forEach((line) => {
    const qty = Math.max(0, Number(line.quantity) || 0);
    const price = Math.max(0, Number(line.unitPrice) || 0);
    const mrp = Math.max(price, Number(line.mrp) || price);
    itemCount += qty;
    mrpTotal += mrp * qty;
    subtotal += price * qty;
  });

  mrpTotal = roundCurrency(mrpTotal);
  subtotal = roundCurrency(subtotal);
  const discount = roundCurrency(Math.max(0, mrpTotal - subtotal));
  const taxAmount = roundCurrency((subtotal * GST_RATE_PERCENT) / 100);
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const total = roundCurrency(subtotal + taxAmount + deliveryFee);

  return { itemCount, mrpTotal, subtotal, discount, taxAmount, deliveryFee, total };
}

export async function searchStorefrontProducts(supabaseAdmin, query) {
  const pincode = String(query.pincode).trim();
  const q = String(query.q || '').trim().toLowerCase();
  const category = String(query.category || '').trim().toLowerCase();
  const unit = String(query.unit || '').trim().toLowerCase();
  const sort = String(query.sort || 'lowest_price');
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);

  const rawRows = await productRepo.fetchStorefrontProductsRpc(supabaseAdmin, pincode);

  const normalized = (rawRows || []).map((row) => {
    const mrp = Number(row.mrp) || 0;
    const price = Number(row.selling_price) || 0;
    const discountPercent = mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
    return {
      id: row.shop_products_id,
      masterProductId: row.master_products_id,
      name: row.name,
      category: row.category_slug || row.category_name,
      categoryName: row.category_name,
      categoryType: row.category_type,
      unit: row.unit,
      price,
      mrp,
      discountPercent: Math.max(0, discountPercent),
      rating: 4.5,
      stock: Number(row.stock) || 0,
      shopId: row.shop_id,
      shopName: row.shop_name,
      shopPincode: row.shop_pincode,
      isNearestFallback: Boolean(row.is_nearest_fallback),
      distanceKm: Number(row.distance_km) || 0,
      imageUrl: row.image_url || '',
    };
  });

  const filtered = normalized.filter((item) => {
    const matchesQ =
      !q || item.name.toLowerCase().includes(q) || item.shopName.toLowerCase().includes(q);
    const matchesCat =
      !category ||
      String(item.category).toLowerCase() === category ||
      String(item.categoryName).toLowerCase() === category;
    const matchesUnit = !unit || item.unit.toLowerCase().includes(unit);
    return matchesQ && matchesCat && matchesUnit;
  });

  const sorted =
    sort === 'lowest_price'
      ? [...filtered].sort((a, b) => a.price - b.price)
      : filtered;

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const offset = (page - 1) * PAGE_SIZE;

  return {
    products: sorted.slice(offset, offset + PAGE_SIZE),
    meta: { pincode, page, totalPages, totalItems },
  };
}

export async function getProductDetails(supabaseAdmin, shopProductId) {
  const item = await productRepo.findShopProductById(supabaseAdmin, shopProductId);
  const ratings = await financeRepo.listRatingsByProduct(supabaseAdmin, item.master_products_id);
  const sellingPrice = roundCurrency(Math.max(0, Number(item.mrp) - Number(item.discount || 0)));
  return {
    product: {
      id: item.shop_products_id,
      masterProductId: item.master_products_id,
      name: item.master_products?.name,
      description: item.master_products?.description || '',
      category: item.master_products?.categories?.name,
      unit: item.quantity,
      price: sellingPrice,
      mrp: Number(item.master_products?.mrp || item.mrp),
      stock: item.stock,
      shop: item.shops,
      imageUrl: item.master_products?.image_url || '',
    },
    ratings,
  };
}

export async function subscribeStockNotification(supabaseAdmin, customerId, shopProductId, pincode) {
  const product = await productRepo.findShopProductById(supabaseAdmin, shopProductId);
  const subscription = await financeRepo.upsertStockNotifyRequest(supabaseAdmin, {
    customer_id: customerId,
    shop_product_id: shopProductId,
    pincode: String(pincode || product.shops?.pincode || '411001'),
  });

  // Notify customer's notification center
  await financeRepo.insertNotification(supabaseAdmin, {
    recipient_user_id: customerId,
    type: 'out_of_stock',
    title: `Out of Stock Alert — ${product.master_products?.name || 'Item'}`,
    message: `${product.master_products?.name || 'Item'} is currently out of stock. You will be notified when restocked.`,
    metadata: { shop_product_id: shopProductId },
  });

  return subscription;
}

export async function getCartSummary(supabaseAdmin, customerId) {
  const items = await cartRepo.listCartItems(supabaseAdmin, customerId);
  const lines = items.map((row) => {
    const sp = row.shop_products;
    const unitPrice = roundCurrency(Math.max(0, Number(sp.mrp) - Number(sp.discount || 0)));
    return {
      cartItemId: row.cart_items_id,
      shopProductId: sp.shop_products_id,
      shopId: sp.shop_id,
      shopName: sp.shops?.shop_name || 'Partner Store',
      masterProductId: sp.master_products_id,
      categoryId: sp.master_products?.category_id || null,
      name: sp.master_products?.name || 'Product',
      unit: sp.quantity,
      quantity: row.quantity,
      unitPrice,
      mrp: Number(sp.mrp),
      availableStock: sp.stock,
    };
  });

  return {
    items: lines,
    totals: calculateTotalsFromLines(lines),
  };
}

export async function addCartItem(supabaseAdmin, customerId, shopProductId, quantity) {
  const sp = await productRepo.findShopProductById(supabaseAdmin, shopProductId);
  if (sp.stock < quantity) {
    throw new AppError(
      `Only ${sp.stock} units available in stock at ${sp.shops?.shop_name || 'shop'}.`,
      409,
      'INSUFFICIENT_STOCK'
    );
  }
  const cart = await cartRepo.getOrCreateCart(supabaseAdmin, customerId);
  return cartRepo.upsertCartItem(supabaseAdmin, {
    cart_id: cart.cart_id,
    customer_id: customerId,
    shop_product_id: shopProductId,
    quantity: Number(quantity),
  });
}

export async function updateCartItem(supabaseAdmin, customerId, cartItemId, quantity) {
  const qty = Number(quantity);
  if (qty <= 0) {
    await cartRepo.deleteCartItem(supabaseAdmin, cartItemId, customerId);
    return { removed: true };
  }
  if (!Number.isInteger(qty)) {
    throw new AppError('Quantity must be a positive integer.', 400, 'VALIDATION_ERROR');
  }
  const existing = await cartRepo.findCartItemById(supabaseAdmin, cartItemId, customerId);
  const availableStock = Number(existing.shop_products?.stock || 0);
  if (availableStock < qty) {
    throw new AppError(
      `Only ${availableStock} units available in stock at ${existing.shop_products?.shops?.shop_name || 'shop'}.`,
      409,
      'INSUFFICIENT_STOCK'
    );
  }
  return cartRepo.updateCartItemQty(supabaseAdmin, cartItemId, customerId, qty);
}

export async function validateOffer(supabaseAdmin, code, subtotal) {
  const offer = await financeRepo.findActiveOfferByCode(supabaseAdmin, code);
  if (!offer) {
    throw new AppError('Invalid or expired offer code.', 404, 'OFFER_INVALID');
  }
  if (Number(subtotal) < Number(offer.min_order_amount)) {
    throw new AppError(
      `Minimum order amount of ₹${offer.min_order_amount} is required for this offer.`,
      422,
      'OFFER_MIN_NOT_MET'
    );
  }
  const discountAmount =
    offer.discount_type === 'percent'
      ? roundCurrency((Number(subtotal) * Number(offer.discount_value)) / 100)
      : roundCurrency(Number(offer.discount_value));
  return { offer, discountAmount };
}

export async function placeCheckoutOrder(supabaseAdmin, customerId, body) {
  const { addressId, addressSnapshot, paymentMethod, paymentDetails = {}, couponCode = '' } = body;

  let resolvedAddress = addressSnapshot;
  if (addressId) {
    resolvedAddress = await userRepo.findAddressById(supabaseAdmin, customerId, addressId);
  }

  const cartSummary = await getCartSummary(supabaseAdmin, customerId);
  if (cartSummary.items.length === 0) {
    throw new AppError('Cannot checkout with an empty cart.', 400, 'CART_EMPTY');
  }

  let couponDiscount = 0;
  if (couponCode) {
    const validated = await validateOffer(supabaseAdmin, couponCode, cartSummary.totals.subtotal);
    couponDiscount = validated.discountAmount;
  }

  const finalCharge = roundCurrency(Math.max(0, cartSummary.totals.total - couponDiscount));

  // Payment balance check per requirement 2.5.4
  if (
    paymentMethod !== 'COD' &&
    paymentDetails.simulatedBalance !== undefined &&
    Number(paymentDetails.simulatedBalance) < finalCharge
  ) {
    throw new AppError('ammount if not sufficient', 422, 'INSUFFICIENT_BALANCE');
  }

  // Group items by shop_id to preserve shop-wise breakdown
  const byShop = new Map();
  cartSummary.items.forEach((line) => {
    if (!byShop.has(line.shopId)) byShop.set(line.shopId, []);
    byShop.get(line.shopId).push(line);
  });

  const marginCache = new Map();
  const resolveMargin = async (categoryId) => {
    const cacheKey = categoryId || '__default__';
    if (!marginCache.has(cacheKey)) {
      marginCache.set(cacheKey, await financeRepo.findMarginForCategory(supabaseAdmin, categoryId || null));
    }
    return marginCache.get(cacheKey);
  };

  for (const line of cartSummary.items) {
    if (Number(line.availableStock || 0) < Number(line.quantity || 0)) {
      throw new AppError(
        `Insufficient stock for ${line.name} (available: ${line.availableStock || 0}, requested: ${line.quantity}).`,
        422,
        'INSUFFICIENT_STOCK'
      );
    }
  }

  const createdOrders = [];
  const expectedDelivery = new Date(Date.now() + 25 * 60 * 1000).toISOString();
  const shopEntries = Array.from(byShop.entries());
  const grandSubtotal = cartSummary.totals.subtotal || 1;
  let remainingCoupon = roundCurrency(Math.min(couponDiscount, cartSummary.totals.total));

  try {
    for (let index = 0; index < shopEntries.length; index += 1) {
      const [shopId, lines] = shopEntries[index];
      const shopTotals = calculateTotalsFromLines(lines);

      const isLast = index === shopEntries.length - 1;
      const shopCouponShare =
        remainingCoupon <= 0
          ? 0
          : isLast
            ? remainingCoupon
            : roundCurrency((remainingCoupon * shopTotals.subtotal) / grandSubtotal);
      remainingCoupon = roundCurrency(Math.max(0, remainingCoupon - shopCouponShare));

      const effectiveDiscountTotal = roundCurrency(shopTotals.discount + shopCouponShare);
      const effectiveTotalAmount = roundCurrency(Math.max(1, shopTotals.total - shopCouponShare));

      let platformMargin = 0;
      let deliveryMargin = 0;
      for (const line of lines) {
        const margin = await resolveMargin(line.categoryId);
        const lineTotal = roundCurrency(line.unitPrice * line.quantity);
        platformMargin += (lineTotal * Number(margin.platform_percent)) / 100;
        deliveryMargin += (lineTotal * Number(margin.delivery_percent)) / 100;
      }
      platformMargin = roundCurrency(platformMargin);
      deliveryMargin = roundCurrency(deliveryMargin);
      const shopkeeperPayout = roundCurrency(
        Math.max(0, shopTotals.subtotal - platformMargin - deliveryMargin)
      );
      const codeSuffix = `${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;

      const order = await orderRepo.insertOrder(supabaseAdmin, {
        order_code: `ORD-${codeSuffix}`,
        invoice_number: `INV-${new Date().getFullYear()}-${codeSuffix}`,
        customer_id: customerId,
        shop_id: shopId,
        address_snapshot: resolvedAddress,
        pincode: resolvedAddress.pincode,
        expected_delivery_at: expectedDelivery,
        status: 'placed',
        subtotal: shopTotals.subtotal,
        discount_total: effectiveDiscountTotal,
        tax_amount: shopTotals.taxAmount,
        delivery_fee: shopTotals.deliveryFee,
        total_amount: effectiveTotalAmount,
        platform_margin_amount: platformMargin,
        shopkeeper_payout_amount: shopkeeperPayout,
        delivery_payout_amount: deliveryMargin,
      });

      const shopOrder = await orderRepo.insertShopOrder(supabaseAdmin, {
        order_id: order.id,
        shop_id: shopId,
        status: 'placed',
        subtotal: shopTotals.subtotal,
        discount_total: effectiveDiscountTotal,
        tax_amount: shopTotals.taxAmount,
        total_amount: effectiveTotalAmount,
      });

      await orderRepo.insertOrderItems(
        supabaseAdmin,
        lines.map((item) => ({
          order_id: order.id,
          shop_order_id: shopOrder.id,
          shop_product_id: item.shopProductId,
          master_product_id: item.masterProductId,
          product_name_snapshot: item.name,
          unit_snapshot: item.unit,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          mrp_snapshot: item.mrp,
        }))
      );

      try {
        await orderRepo.reserveOrderStock(supabaseAdmin, order.id);
      } catch (reserveErr) {
        await supabaseAdmin
          .from('orders')
          .update({ status: 'cancelled', rejection_reason: 'Stock reservation failed during checkout' })
          .eq('id', order.id);
        await supabaseAdmin
          .from('shop_orders')
          .update({ status: 'cancelled' })
          .eq('order_id', order.id);
        throw reserveErr;
      }

      const cardLast4 = paymentDetails.cardNumber
        ? String(paymentDetails.cardNumber).replace(/\D/g, '').slice(-4)
        : null;

      await orderRepo.insertPayment(supabaseAdmin, {
        order_id: order.id,
        payment_method: paymentMethod,
        amount: effectiveTotalAmount,
        upi_app: paymentDetails.upiApp || null,
        upi_id_masked: paymentDetails.upiId || null,
        card_last4: cardLast4,
        bank_ifsc: paymentDetails.bankIfsc || null,
        transaction_id: `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        payment_status: paymentMethod === 'COD' ? 'pending' : 'successful',
        paid_at: paymentMethod === 'COD' ? null : new Date().toISOString(),
      });

      const fullOrder = await orderRepo.findOrderById(supabaseAdmin, order.id);
      createdOrders.push(fullOrder);
    }
  } catch (checkoutErr) {
    for (const prevOrder of createdOrders) {
      await orderRepo
        .cancelCustomerOrderWithRestock(
          supabaseAdmin,
          prevOrder.id,
          customerId,
          'Checkout rollback after stock conflict'
        )
        .catch(() => {});
    }
    throw checkoutErr;
  }

  await cartRepo.clearCart(supabaseAdmin, customerId);

  return {
    orders: createdOrders,
    paymentMethod,
  };
}

export async function getCustomerOrders(supabaseAdmin, customerId, filters = {}) {
  const all = await orderRepo.listOrdersForCustomer(supabaseAdmin, customerId);
  const { type, q, from, to } = filters;
  const query = String(q || '').trim().toLowerCase();

  return all.filter((order) => {
    const isFinished = DELIVERED_EQUIVALENT_STATUSES.has(order.status) || order.status === 'cancelled' || order.status === 'rejected';
    if (type === 'active' && isFinished) return false;
    if (type === 'past' && !isFinished) return false;
    if (from && order.created_at.slice(0, 10) < from) return false;
    if (to && order.created_at.slice(0, 10) > to) return false;
    if (query) {
      const matchesCode = order.order_code.toLowerCase().includes(query);
      const matchesShop = (order.shops?.shop_name || '').toLowerCase().includes(query);
      if (!matchesCode && !matchesShop) return false;
    }
    return true;
  });
}

export async function getOrderDetails(supabaseAdmin, customerId, orderId) {
  const order = await orderRepo.findOrderById(supabaseAdmin, orderId);
  if (order.customer_id !== customerId) {
    throw new AppError('Order does not belong to current customer.', 403, 'FORBIDDEN');
  }
  return order;
}

export async function cancelCustomerOrder(supabaseAdmin, customerId, orderId, reason = 'Cancelled by customer') {
  const order = await getOrderDetails(supabaseAdmin, customerId, orderId);
  if (!['placed', 'accepted', 'preparing', 'ready_for_pickup', 'packed'].includes(order.status)) {
    throw new AppError('Order can only be cancelled before pickup.', 422, 'CANNOT_CANCEL');
  }
  return orderRepo.cancelCustomerOrderWithRestock(supabaseAdmin, orderId, customerId, reason);
}

export async function getOrderInvoice(supabaseAdmin, customerId, orderId) {
  const order = await getOrderDetails(supabaseAdmin, customerId, orderId);
  const subtotal = Number(order.subtotal || 0);
  const discountTotal = Number(order.discount_total || 0);
  const deliveryFee = Number(order.delivery_fee || 0);
  const totalAmount = Number(order.total_amount || 0);
  const taxAmount =
    order.tax_amount !== undefined && order.tax_amount !== null
      ? Number(order.tax_amount)
      : roundCurrency((Math.max(0, subtotal - discountTotal) * 5) / 105);

  return {
    invoiceNumber: order.invoice_number || `INV-${order.order_code}`,
    orderCode: order.order_code,
    orderDate: order.created_at,
    shop: {
      name: order.shops?.shop_name,
      shop_name: order.shops?.shop_name,
      gstNumber: order.shops?.gst_number,
      gst_number: order.shops?.gst_number,
      address: order.shops?.address,
      phone: order.shops?.phone,
    },
    shippingAddress: order.address_snapshot,
    items: order.order_items || [],
    subtotal,
    discountTotal,
    taxRatePercent: 5,
    taxAmount,
    deliveryFee,
    totalAmount,
    totals: {
      subtotal,
      discount: discountTotal,
      taxRatePercent: 5,
      taxAmount,
      deliveryFee,
      finalPayable: totalAmount,
    },
    payment: (order.payments || [])[0] || null,
  };
}

export async function requestReturnOrReplacement(supabaseAdmin, customerId, orderId, body) {
  const order = await getOrderDetails(supabaseAdmin, customerId, orderId);
  if (!DELIVERED_EQUIVALENT_STATUSES.has(order.status)) {
    throw new AppError('Return or replacement is only available for delivered orders.', 422, 'NOT_DELIVERED');
  }
  const ticket = await orderRepo.insertReturnReplacement(supabaseAdmin, {
    order_id: orderId,
    order_item_id: body.orderItemId || null,
    customer_id: customerId,
    request_type: body.requestType,
    reason: body.reason,
    note: body.note || '',
    refund_amount: body.requestType === 'return' ? Number(order.total_amount) : 0,
  });
  await orderRepo.updateOrderById(supabaseAdmin, orderId, {
    status: body.requestType === 'return' ? 'return_requested' : 'replace_requested',
  });
  return ticket;
}

export async function ratePurchasedProduct(supabaseAdmin, customerId, body) {
  return financeRepo.upsertProductRating(supabaseAdmin, {
    customer_id: customerId,
    order_id: body.orderId,
    master_product_id: body.masterProductId,
    rating: Number(body.rating),
    comment: String(body.comment || '').trim(),
  });
}
