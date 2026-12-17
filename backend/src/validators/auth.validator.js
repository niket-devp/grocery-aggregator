const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\d{10}$/;

export function validateSignup(body) {
  const { firstName, lastName, username, email, phone, password, confirmPassword } = body;
  if (!String(firstName || '').trim() || !String(lastName || '').trim()) {
    return 'First name and last name are required.';
  }
  if (!String(username || '').trim() || String(username).trim().length < 3) {
    return 'Username must be at least 3 characters.';
  }
  if (!EMAIL_RE.test(String(email || '').trim())) {
    return 'Enter a valid email address.';
  }
  if (!PHONE_RE.test(String(phone || '').replace(/\D/g, ''))) {
    return 'Enter a valid 10-digit contact number.';
  }
  if (String(password || '').length < 6) {
    return 'Password must be at least 6 characters.';
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return 'Password and re-entered password must match.';
  }
  return null;
}

export function validateLogin(body) {
  const { identifier, email, password } = body;
  const loginId = String(identifier || email || '').trim();
  if (!loginId) {
    return 'Username or email is required.';
  }
  if (!password || String(password).length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
}

export function validateProfileUpdate(body) {
  if (body.phone !== undefined && !PHONE_RE.test(String(body.phone).replace(/\D/g, ''))) {
    return 'Contact number must be 10 digits.';
  }
  if (body.pincode !== undefined && body.pincode !== '' && !/^\d{6}$/.test(String(body.pincode).trim())) {
    return 'Pincode must be 6 digits.';
  }
  return null;
}

export function validateChangePassword(body) {
  if (!String(body.currentPassword || '')) {
    return 'Current password is required.';
  }
  if (!body.newPassword || String(body.newPassword).length < 6) {
    return 'New password must be at least 6 characters.';
  }
  return null;
}
