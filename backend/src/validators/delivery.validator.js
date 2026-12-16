import { RIDER_AVAILABILITY } from '../constants/roles.js';

export function validateDeliveryRegistration(body) {
  const { city, pincode, vehicleType, vehicleNumber, licenseNumber } = body;
  if (!String(city || '').trim() || !/^\d{6}$/.test(String(pincode || '').trim())) {
    return 'city and a valid 6-digit pincode are required.';
  }
  if (!String(vehicleType || '').trim() || !String(vehicleNumber || '').trim() || !String(licenseNumber || '').trim()) {
    return 'vehicleType, vehicleNumber, and licenseNumber are required.';
  }
  return null;
}

export function validateDeliveryAvailability(body) {
  if (body.availability !== undefined && !RIDER_AVAILABILITY.includes(body.availability)) {
    return `availability must be ${RIDER_AVAILABILITY.join(' or ')}.`;
  }
  return null;
}

export function validateAssignmentResponse(body) {
  if (!['accept', 'reject'].includes(body.action)) {
    return 'action must be accept or reject.';
  }
  return null;
}
