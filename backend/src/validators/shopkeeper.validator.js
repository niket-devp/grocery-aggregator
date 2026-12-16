export function validateShopRegistration(body) {
  const { shopName, address, city, pincode, phone } = body;
  if (!String(shopName || '').trim() || !String(address || '').trim() || !String(city || '').trim()) {
    return 'shopName, address, and city are required.';
  }
  if (!/^\d{6}$/.test(String(pincode || '').trim())) {
    return 'A valid 6-digit pincode is required.';
  }
  if (phone !== undefined && !/^\d{10}$/.test(String(phone).replace(/\D/g, ''))) {
    return 'Phone number must be 10 digits.';
  }
  return null;
}

export function validateShopProductPayload(body, isPartial = false) {
  if (!isPartial) {
    if (!body.masterProductsId || !String(body.quantity || '').trim()) {
      return 'masterProductsId and quantity (e.g. 1 L) are required.';
    }
    if (Number(body.mrp) <= 0 || Number.isNaN(Number(body.mrp))) {
      return 'Shop MRP must be greater than 0.';
    }
  }
  if (body.discount !== undefined && Number(body.discount) < 0) {
    return 'Discount cannot be negative.';
  }
  if (body.stock !== undefined && (!Number.isInteger(Number(body.stock)) || Number(body.stock) < 0)) {
    return 'Stock must be a non-negative integer.';
  }
  return null;
}

export function validateProductRequestPayload(body) {
  if (!String(body.productName || '').trim() || !body.categoryId || !String(body.unitLabel || '').trim()) {
    return 'productName, categoryId, and unitLabel are required.';
  }
  if (Number(body.proposedMrp) <= 0 || Number.isNaN(Number(body.proposedMrp))) {
    return 'proposedMrp must be greater than 0.';
  }
  return null;
}
