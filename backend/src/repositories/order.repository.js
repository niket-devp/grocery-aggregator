import AppError from '../utils/AppError.js';
import { unwrapSupabase } from '../utils/dbHelper.js';

export async function insertOrder(supabase, payload) {
  return unwrapSupabase(await supabase.from('orders').insert(payload).select().single());
}

export async function insertShopOrder(supabase, payload) {
  return unwrapSupabase(await supabase.from('shop_orders').insert(payload).select().single());
}

export async function insertOrderItems(supabase, items) {
  return unwrapSupabase(await supabase.from('order_items').insert(items).select());
}

export async function insertPayment(supabase, payload) {
  return unwrapSupabase(await supabase.from('payments').insert(payload).select().single());
}

export async function listOrdersForCustomer(supabase, customerId) {
  return unwrapSupabase(
    await supabase
      .from('orders')
      .select('*, shops(shop_name, gst_number, address, phone), shop_orders(*), order_items(*), payments(*), order_status_history(*), delivery_assignments(*, delivery_partners(name, phone, vehicle_type, vehicle_number))')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
  );
}

export async function findOrderById(supabase, orderId) {
  return unwrapSupabase(
    await supabase
      .from('orders')
      .select('*, shops(shop_id, shop_name, gst_number, address, phone, pincode), shop_orders(*), order_items(*), payments(*), order_status_history(*), delivery_assignments(*, delivery_partners(name, phone, vehicle_type, vehicle_number))')
      .eq('id', orderId)
      .single(),
    'Order not found.'
  );
}

export async function updateOrderById(supabase, orderId, updates) {
  return unwrapSupabase(
    await supabase.from('orders').update(updates).eq('id', orderId).select().single(),
    'Order not found.'
  );
}

export async function listAllOrdersAdmin(supabase, { status = '', shopId = '' } = {}) {
  let query = supabase
    .from('orders')
    .select('*, users!orders_customer_id_fkey(fullname, phone), shops(shop_name, pincode), shop_orders(*), order_items(*), payments(*), delivery_assignments(id, assignment_status, delivery_partners(id, name, phone))')
    .order('created_at', { ascending: false });
  if (status) query = query.eq('status', status);
  if (shopId) query = query.eq('shop_id', shopId);
  return unwrapSupabase(await query);
}

export async function listShopOrdersForShop(supabase, shopId) {
  return unwrapSupabase(
    await supabase
      .from('shop_orders')
      .select('*, orders(id, order_code, customer_id, address_snapshot, pincode, created_at, users!orders_customer_id_fkey(fullname, phone), payments(payment_method, payment_status)), order_items(*)')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false })
  );
}

export async function findShopOrderById(supabase, shopOrderId) {
  return unwrapSupabase(
    await supabase.from('shop_orders').select('*').eq('id', shopOrderId).single(),
    'Shop order not found.'
  );
}

export async function updateShopOrderById(supabase, shopOrderId, updates) {
  return unwrapSupabase(
    await supabase.from('shop_orders').update(updates).eq('id', shopOrderId).select().single(),
    'Shop order not found.'
  );
}

export async function reserveOrderStock(supabase, orderId) {
  if (typeof supabase.rpc === 'function') {
    const { data, error } = await supabase.rpc('reserve_order_stock', { p_order_id: orderId });
    if (!error) return data;
    if (!isMissingRpcError(error)) {
      const isStockErr = String(error.message || '').toLowerCase().includes('insufficient stock');
      throw new AppError(error.message, isStockErr ? 422 : 400, isStockErr ? 'INSUFFICIENT_STOCK' : error.code || 'RESERVE_FAILED');
    }
  }

  const order = await findOrderById(supabase, orderId);
  const items = (Array.isArray(order.order_items) ? order.order_items : []).filter(
    (item) => !item.stock_deducted && item.shop_product_id && Number(item.quantity) > 0
  );

  const plans = [];
  for (const item of items) {
    const product = unwrapSupabase(
      await supabase
        .from('shop_products')
        .select('shop_products_id, stock, reserved_stock')
        .eq('shop_products_id', item.shop_product_id)
        .single()
    );
    const available = Number(product.stock || 0);
    const qty = Number(item.quantity);
    if (available < qty) {
      throw new AppError(
        `Insufficient stock for ${item.product_name_snapshot || 'item'} (available: ${available}, required: ${qty}).`,
        422,
        'INSUFFICIENT_STOCK'
      );
    }
    plans.push({
      orderItemId: item.id,
      shopProductId: item.shop_product_id,
      nextStock: available - qty,
      nextReserved: Number(product.reserved_stock || 0) + qty,
    });
  }

  for (const plan of plans) {
    unwrapSupabase(
      await supabase
        .from('shop_products')
        .update({ stock: plan.nextStock, reserved_stock: plan.nextReserved })
        .eq('shop_products_id', plan.shopProductId)
    );
    unwrapSupabase(
      await supabase
        .from('order_items')
        .update({ stock_deducted: true })
        .eq('id', plan.orderItemId)
    );
  }

  await supabase
    .from('shop_orders')
    .update({ stock_deducted: true, reserved_released: false })
    .eq('order_id', orderId);

  return order;
}

export async function acceptShopOrderRpc(supabase, shopOrderId) {
  if (typeof supabase.rpc === 'function') {
    const { data, error } = await supabase.rpc('accept_shop_order', { p_shop_order_id: shopOrderId });
    if (!error) return data;
    if (!isMissingRpcError(error)) {
      throw new AppError(error.message, 400, error.code || 'ACCEPT_FAILED');
    }
  }

  const existing = await findShopOrderById(supabase, shopOrderId);
  if (existing.status !== 'placed') {
    throw new AppError(`Shop order ${shopOrderId} is already processed (status: ${existing.status}).`, 422, 'INVALID_TRANSITION');
  }
  if (!existing.stock_deducted) {
    await reserveOrderStock(supabase, existing.order_id);
  }
  const updated = await updateShopOrderById(supabase, shopOrderId, {
    status: 'accepted',
    stock_deducted: true,
  });
  await updateOrderById(supabase, existing.order_id, { status: 'accepted' });
  return updated;
}

function isMissingRpcError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return code === 'PGRST202' || code === '42883' || msg.includes('could not find the function') || msg.includes('does not exist');
}

export async function findShopOrdersByOrderId(supabase, orderId) {
  return unwrapSupabase(await supabase.from('shop_orders').select('*').eq('order_id', orderId));
}

export async function releaseReservedStockOnPickup(supabase, shopOrderId, nextStatus = 'picked_up') {
  if (typeof supabase.rpc === 'function') {
    const { data, error } = await supabase.rpc('release_reserved_stock_on_pickup', {
      p_shop_order_id: shopOrderId,
      p_next_status: nextStatus,
    });
    if (!error) return data;
    if (!isMissingRpcError(error)) {
      throw Object.assign(new Error(error.message), { code: error.code });
    }
  }

  const shopOrder = await findShopOrderById(supabase, shopOrderId);
  const alreadyReleased = Boolean(shopOrder.reserved_released);

  if (['cancelled', 'rejected'].includes(shopOrder.status)) {
    throw new AppError(`Cannot mark ${shopOrder.status} order as ${nextStatus}.`, 422, 'INVALID_TRANSITION');
  }

  let shouldMarkReleased = alreadyReleased;

  if (shopOrder.stock_deducted && !alreadyReleased) {
    const items = unwrapSupabase(
      await supabase
        .from('order_items')
        .select('id, shop_product_id, shop_order_id, product_name_snapshot, quantity, stock_deducted')
        .eq('order_id', shopOrder.order_id)
        .eq('stock_deducted', true)
    );
    const matchingItems = items.filter(
      (item) =>
        (!item.shop_order_id || item.shop_order_id === shopOrderId) &&
        item.shop_product_id &&
        Number(item.quantity) > 0
    );

    if (matchingItems.length === 0) {
      throw new AppError(
        `Cannot mark reserved_released for shop order ${shopOrderId}: no deducted items found.`,
        422,
        'RESERVATION_RELEASE_FAILED'
      );
    }

    const releasePlans = [];
    for (const item of matchingItems) {
      const product = unwrapSupabase(
        await supabase
          .from('shop_products')
          .select('shop_products_id, reserved_stock')
          .eq('shop_products_id', item.shop_product_id)
          .single()
      );
      const currentReserved = Number(product.reserved_stock || 0);
      const qty = Number(item.quantity);
      if (currentReserved < qty) {
        throw new AppError(
          `Cannot release reserved stock for ${item.product_name_snapshot || item.shop_product_id}: insufficient reserved_stock (${currentReserved} < ${qty}).`,
          422,
          'INSUFFICIENT_RESERVED_STOCK'
        );
      }
      releasePlans.push({
        shopProductId: item.shop_product_id,
        nextReserved: currentReserved - qty,
      });
    }

    let releasedCount = 0;
    for (const plan of releasePlans) {
      unwrapSupabase(
        await supabase
          .from('shop_products')
          .update({ reserved_stock: plan.nextReserved })
          .eq('shop_products_id', plan.shopProductId)
      );
      releasedCount += 1;
    }

    if (releasedCount !== matchingItems.length) {
      throw new AppError('Incomplete stock reservation release.', 422, 'RESERVATION_RELEASE_FAILED');
    }
    shouldMarkReleased = true;
  }

  const updatedShopOrder = await updateShopOrderById(supabase, shopOrderId, {
    status: nextStatus,
    ...(shouldMarkReleased ? { reserved_released: true } : {}),
  });
  await updateOrderById(supabase, shopOrder.order_id, { status: nextStatus });
  return updatedShopOrder;
}

async function restoreReservedItemsFallback(supabase, items, releasedShopOrderIds = new Set()) {
  const targetItems = items.filter(
    (item) =>
      item.stock_deducted &&
      item.shop_product_id &&
      Number(item.quantity) > 0 &&
      !(item.shop_order_id && releasedShopOrderIds.has(item.shop_order_id))
  );

  const restorePlans = [];
  for (const item of targetItems) {
    const product = unwrapSupabase(
      await supabase
        .from('shop_products')
        .select('shop_products_id, stock, reserved_stock')
        .eq('shop_products_id', item.shop_product_id)
        .single()
    );
    const qty = Number(item.quantity);
    const currentReserved = Number(product.reserved_stock || 0);
    if (currentReserved < qty) {
      throw new AppError(
        `Cannot restore reserved stock for ${item.product_name_snapshot || item.shop_product_id}: insufficient reserved_stock.`,
        422,
        'INSUFFICIENT_RESERVED_STOCK'
      );
    }
    restorePlans.push({
      orderItemId: item.id,
      shopProductId: item.shop_product_id,
      nextStock: Number(product.stock || 0) + qty,
      nextReserved: currentReserved - qty,
    });
  }

  for (const plan of restorePlans) {
    unwrapSupabase(
      await supabase
        .from('shop_products')
        .update({ stock: plan.nextStock, reserved_stock: plan.nextReserved })
        .eq('shop_products_id', plan.shopProductId)
    );
    unwrapSupabase(
      await supabase
        .from('order_items')
        .update({ stock_deducted: false })
        .eq('id', plan.orderItemId)
    );
  }
}

export async function cancelCustomerOrderWithRestock(
  supabase,
  orderId,
  customerId,
  reason = 'Cancelled by customer'
) {
  if (typeof supabase.rpc === 'function') {
    const { data, error } = await supabase.rpc('cancel_customer_order', {
      p_order_id: orderId,
      p_customer_id: customerId,
      p_reason: reason,
    });
    if (!error) return data;
    if (!isMissingRpcError(error)) {
      throw Object.assign(new Error(error.message), { code: error.code });
    }
  }

  const order = await findOrderById(supabase, orderId);
  const items = Array.isArray(order.order_items) ? order.order_items : [];
  const shopOrders = Array.isArray(order.shop_orders) ? order.shop_orders : [];
  const releasedShopOrderIds = new Set(
    shopOrders.filter((so) => so.reserved_released).map((so) => so.id)
  );

  await restoreReservedItemsFallback(supabase, items, releasedShopOrderIds);

  await supabase
    .from('shop_orders')
    .update({ status: 'cancelled', stock_deducted: false, reserved_released: false })
    .eq('order_id', orderId);

  await supabase
    .from('delivery_assignments')
    .update({ assignment_status: 'cancelled' })
    .eq('order_id', orderId)
    .in('assignment_status', ['pending_acceptance', 'assigned']);

  return updateOrderById(supabase, orderId, {
    status: 'cancelled',
    rejection_reason: reason,
  });
}

export async function rejectShopOrderWithRestock(
  supabase,
  shopOrderId,
  reason = 'Rejected by shopkeeper'
) {
  if (typeof supabase.rpc === 'function') {
    const { data, error } = await supabase.rpc('reject_shop_order', {
      p_shop_order_id: shopOrderId,
      p_reason: reason,
    });
    if (!error) return data;
    if (!isMissingRpcError(error)) {
      throw new AppError(error.message, 422, error.code || 'REJECT_FAILED');
    }
  }

  const shopOrder = await findShopOrderById(supabase, shopOrderId);
  if (
    !['placed', 'accepted', 'preparing', 'ready_for_pickup', 'packed'].includes(shopOrder.status) ||
    shopOrder.reserved_released
  ) {
    throw new AppError(
      `Only pre-pickup orders can be rejected (current status: ${shopOrder.status}).`,
      422,
      'INVALID_TRANSITION'
    );
  }

  if (shopOrder.stock_deducted && !shopOrder.reserved_released) {
    const items = unwrapSupabase(
      await supabase
        .from('order_items')
        .select('id, shop_product_id, shop_order_id, product_name_snapshot, quantity, stock_deducted')
        .eq('order_id', shopOrder.order_id)
        .eq('stock_deducted', true)
    );
    const matchingItems = items.filter(
      (item) => !item.shop_order_id || item.shop_order_id === shopOrderId
    );
    await restoreReservedItemsFallback(supabase, matchingItems);
  }

  const updatedShopOrder = await updateShopOrderById(supabase, shopOrderId, {
    status: 'rejected',
    stock_deducted: false,
    reserved_released: false,
  });

  await supabase
    .from('delivery_assignments')
    .update({ assignment_status: 'cancelled' })
    .eq('order_id', shopOrder.order_id)
    .in('assignment_status', ['pending_acceptance', 'assigned']);

  await updateOrderById(supabase, shopOrder.order_id, {
    status: 'rejected',
    rejection_reason: reason,
  });

  return updatedShopOrder;
}

export async function insertReturnReplacement(supabase, payload) {
  return unwrapSupabase(
    await supabase.from('returns_replacements').insert(payload).select().single()
  );
}

export async function listReturnsForShop(supabase, shopId) {
  return unwrapSupabase(
    await supabase
      .from('returns_replacements')
      .select('*, orders!inner(id, order_code, shop_id, customer_id, users!orders_customer_id_fkey(fullname, phone)), order_items(*)')
      .eq('orders.shop_id', shopId)
      .order('requested_at', { ascending: false })
  );
}

export async function findReturnById(supabase, id) {
  return unwrapSupabase(
    await supabase
      .from('returns_replacements')
      .select('*, orders(id, shop_id, order_items(id, shop_product_id, quantity))')
      .eq('id', id)
      .single(),
    'Return request not found.'
  );
}

export async function updateReturnReplacement(supabase, id, updates) {
  return unwrapSupabase(
    await supabase.from('returns_replacements').update(updates).eq('id', id).select().single(),
    'Return request not found.'
  );
}
