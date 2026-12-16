export const ORDER_STATUSES = Object.freeze([
  'placed',
  'accepted',
  'preparing',
  'ready_for_pickup',
  'assigned',
  'packed',
  'picked_up',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'rejected',
  'return_requested',
  'return_approved',
  'returned',
  'replace_requested',
  'replace_approved',
  'replaced',
]);

export const PAYMENT_METHODS = Object.freeze(['COD', 'UPI', 'Card', 'Net Banking']);

export const DELIVERED_EQUIVALENT_STATUSES = new Set([
  'delivered',
  'return_requested',
  'return_approved',
  'returned',
  'replace_requested',
  'replace_approved',
  'replaced',
]);

export const FREE_DELIVERY_THRESHOLD = 499;
export const STANDARD_DELIVERY_FEE = 25;
export const GST_RATE_PERCENT = 5;
export const DEFAULT_BASE_DELIVERY_PAYOUT = 35;
