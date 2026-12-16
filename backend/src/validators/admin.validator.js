import { ACCOUNT_STATUSES, APPROVAL_STATUSES, PINCODE_ACCESS_TYPES } from '../constants/roles.js';

export function validateAccountStatus(body) {
  if (!ACCOUNT_STATUSES.includes(body.status)) {
    return `Status must be one of: ${ACCOUNT_STATUSES.join(', ')}.`;
  }
  return null;
}

export function validateApprovalStatus(body) {
  if (!APPROVAL_STATUSES.includes(body.status)) {
    return `Approval status must be one of: ${APPROVAL_STATUSES.join(', ')}.`;
  }
  return null;
}

export function validateMasterProductPayload(body, isPartial = false) {
  if (!isPartial) {
    if (!body.categoryId || !String(body.name || '').trim()) {
      return 'categoryId and product name are required.';
    }
    if (Number(body.mrp) <= 0 || Number.isNaN(Number(body.mrp))) {
      return 'MRP must be greater than 0.';
    }
  } else if (body.mrp !== undefined && (Number(body.mrp) <= 0 || Number.isNaN(Number(body.mrp)))) {
    return 'MRP must be greater than 0.';
  }
  if (body.threshold !== undefined && Number(body.threshold) < 0) {
    return 'Threshold cannot be negative.';
  }
  return null;
}

export function validatePincodeRulePayload(body) {
  if (!/^\d{6}$/.test(String(body.pincode || '').trim())) {
    return 'A valid 6-digit pincode is required.';
  }
  if (!PINCODE_ACCESS_TYPES.includes(body.accessType)) {
    return `accessType must be ${PINCODE_ACCESS_TYPES.join(' or ')}.`;
  }
  return null;
}

export function validatePincodeNeighborPayload(body) {
  const src = String(body.sourcePincode || '').trim();
  const dst = String(body.nearestPincode || '').trim();
  if (!/^\d{6}$/.test(src) || !/^\d{6}$/.test(dst)) {
    return 'Both sourcePincode and nearestPincode must be valid 6-digit pincodes.';
  }
  if (src === dst) {
    return 'sourcePincode and nearestPincode cannot be identical.';
  }
  return null;
}

export function validateMarginPayload(body) {
  const p = Number(body.platformPercent);
  const s = Number(body.shopkeeperPercent);
  const d = Number(body.deliveryPercent);
  if ([p, s, d].some((v) => Number.isNaN(v) || v < 0 || v > 100)) {
    return 'Margin percentages must be numbers between 0 and 100.';
  }
  if (Math.round((p + s + d) * 100) / 100 !== 100) {
    return 'Commission percentages must total 100%.';
  }
  return null;
}
