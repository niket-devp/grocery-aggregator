const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\d{10}$/;

export function validateSignup(body) {
  const { firstName, lastName, fullname, username, email, phone, password, confirmPassword } = body;
  const resolvedName = String(fullname || [firstName, lastName].filter(Boolean).join(' ')).trim();
  if (!resolvedName || resolvedName.length < 2) {
    return 'Full name (at least 2 characters) is required.';
  }
  const cleanUsername = String(username || '').trim();
  if (!cleanUsername || cleanUsername.length < 3) {
    return 'Username must be at least 3 characters.';
  }
  if (/[\s@]/.test(cleanUsername)) {
    return 'Username cannot contain spaces or @.';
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
  const { identifier, email, password, portal } = body;
  const isShopkeeperPortal = String(portal || '').trim().toLowerCase() === 'shopkeeper';
  const loginId = String(isShopkeeperPortal ? identifier || '' : identifier || email || '').trim();
  if (isShopkeeperPortal && (!loginId || loginId.includes('@'))) {
    return 'Shopkeeper login requires your generated username (email login is not allowed).';
  }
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
