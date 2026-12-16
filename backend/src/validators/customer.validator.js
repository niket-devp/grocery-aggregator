import { PAYMENT_METHODS } from '../constants/orders.js';

export function validatePincodeQuery(query) {
  const pincode = String(query.pincode || '').trim();
  if (!/^\d{6}$/.test(pincode)) {
    return 'A valid 6-digit pincode query parameter is required.';
  }
  return null;
}

export function validateAddressPayload(body, isPartial = false) {
  const { label, fullName, phone, street, city, state, pincode } = body;
  if (!isPartial) {
    if (!label || !['Home', 'Office', 'Other'].includes(label)) {
      return 'Address label must be Home, Office, or Other.';
    }
    if (!String(fullName || '').trim()) return 'Full name is required.';
    if (!/^\d{10}$/.test(String(phone || '').replace(/\D/g, ''))) {
      return 'A valid 10-digit phone number is required.';
    }
    if (!String(street || '').trim() || !String(city || '').trim() || !String(state || '').trim()) {
      return 'Street, city, and state are required.';
    }
    if (!/^\d{6}$/.test(String(pincode || '').trim())) {
      return 'A valid 6-digit pincode is required.';
    }
  } else {
    if (label !== undefined && !['Home', 'Office', 'Other'].includes(label)) {
      return 'Address label must be Home, Office, or Other.';
    }
    if (phone !== undefined && !/^\d{10}$/.test(String(phone).replace(/\D/g, ''))) {
      return 'Phone number must be 10 digits.';
    }
    if (pincode !== undefined && !/^\d{6}$/.test(String(pincode).trim())) {
      return 'Pincode must be 6 digits.';
    }
  }
  return null;
}

export function validateCartItemPayload(body) {
  if (!body.shopProductId) {
    return 'shopProductId is required.';
  }
  const qty = Number(body.quantity ?? 1);
  if (!Number.isInteger(qty) || qty <= 0) {
    return 'Quantity must be a positive integer.';
  }
  return null;
}

export function validateCheckoutPayload(body) {
  const { addressId, addressSnapshot, paymentMethod, paymentDetails = {} } = body;
  if (!addressId && !addressSnapshot) {
    return 'Either addressId or addressSnapshot is required.';
  }
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return `paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}.`;
  }
  if (paymentMethod === 'UPI') {
    const upiId = String(paymentDetails.upiId || '').trim();
    if (!upiId || !upiId.includes('@')) {
      return 'Enter a valid UPI ID (e.g. name@okaxis).';
    }
  }
  if (paymentMethod === 'Card') {
    const digits = String(paymentDetails.cardNumber || '').replace(/\D/g, '');
    if (digits.length !== 16) return 'Enter a valid 16-digit card number.';
    if (!/^\d{2}\/\d{2}$/.test(String(paymentDetails.expiry || '').trim())) {
      return 'Enter card expiry in MM/YY format.';
    }
    if (!/^\d{3,4}$/.test(String(paymentDetails.cvv || '').trim())) {
      return 'Enter a valid 3 or 4 digit CVV.';
    }
  }
  if (paymentMethod === 'Net Banking') {
    const acc = String(paymentDetails.accountNumber || '').replace(/\D/g, '');
    if (acc.length < 9 || acc.length > 18) {
      return 'Enter a valid bank account number (9 to 18 digits).';
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(String(paymentDetails.bankIfsc || '').trim())) {
      return 'Enter a valid 11-character IFSC code.';
    }
  }
  return null;
}

export function validateRatingPayload(body) {
  const { orderId, masterProductId, rating } = body;
  if (!orderId || !masterProductId) {
    return 'orderId and masterProductId are required.';
  }
  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return 'Rating must be an integer between 1 and 5.';
  }
  return null;
}

export function validateReturnPayload(body) {
  if (!['return', 'replace'].includes(body.requestType)) {
    return 'requestType must be return or replace.';
  }
  if (!String(body.reason || '').trim()) {
    return 'Reason is required for return or replacement.';
  }
  return null;
}
