import { createSupabaseUserClient } from '../config/supabase.js';
import * as userRepo from '../repositories/user.repository.js';
import * as shopRepo from '../repositories/shop.repository.js';
import * as financeRepo from '../repositories/finance.repository.js';
import AppError from '../utils/AppError.js';

export async function signup(supabaseAdmin, payload) {
  const {
    firstName = '',
    lastName = '',
    fullname: rawFullname = '',
    username,
    email,
    phone,
    address = '',
    password,
    pincode = null,
  } = payload;
  const fullname = String(
    rawFullname || [String(firstName).trim(), String(lastName).trim()].filter(Boolean).join(' ')
  ).trim();
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanUsername = String(username).trim().toLowerCase();
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

  const existingByUsername = await userRepo.findUserByUsername(supabaseAdmin, cleanUsername);
  if (existingByUsername) {
    throw new AppError(
      'Username is already taken. Please choose a different username.',
      409,
      'USERNAME_TAKEN'
    );
  }

  const { data: createdAuth, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: cleanEmail,
    password,
    email_confirm: true,
    user_metadata: {
      fullname,
      username: cleanUsername,
      phone: cleanPhone,
      address: String(address).trim(),
      role: 'customer',
      pincode,
    },
  });

  if (authError || !createdAuth?.user) {
    throw new AppError(authError?.message || 'Could not create user account.', 400, 'SIGNUP_FAILED');
  }

  let profile = await userRepo.findUserById(supabaseAdmin, createdAuth.user.id);
  if (profile.fullname !== fullname || profile.username !== cleanUsername) {
    profile = await userRepo.updateUserById(supabaseAdmin, createdAuth.user.id, {
      fullname,
      username: cleanUsername,
    });
  }
  return { user: profile };
}

export async function login(supabaseAdmin, { identifier, email, password, portal = '' }) {
  const isShopkeeperPortal = String(portal || '').trim().toLowerCase() === 'shopkeeper';
  const rawId = String(isShopkeeperPortal ? identifier || '' : identifier || email || '')
    .trim()
    .toLowerCase();

  if (isShopkeeperPortal) {
    if (!rawId || rawId.includes('@') || (!identifier && email)) {
      throw new AppError(
        'Shopkeeper sign-in is allowed only with the generated username and password (email sign-in is not allowed).',
        400,
        'SHOPKEEPER_USERNAME_ONLY'
      );
    }
  }

  let loginEmail = rawId;
  let matchedUser = null;

  if (isShopkeeperPortal) {
    matchedUser = await userRepo.findUserByUsername(supabaseAdmin, rawId);
    if (!matchedUser) {
      throw new AppError('Invalid shopkeeper username or password.', 401, 'INVALID_CREDENTIALS');
    }
    loginEmail = matchedUser.email;
  } else if (!rawId.includes('@')) {
    matchedUser = await userRepo.findUserByIdentifier(supabaseAdmin, rawId);
    if (!matchedUser) {
      throw new AppError('Invalid username or password.', 401, 'INVALID_CREDENTIALS');
    }
    loginEmail = matchedUser.email;
  }

  const publicClient = createSupabaseUserClient();
  const { data, error } = await publicClient.auth.signInWithPassword({
    email: loginEmail,
    password,
  });

  if (error || !data?.session || !data?.user) {
    throw new AppError(
      isShopkeeperPortal
        ? 'Invalid shopkeeper username or password.'
        : error?.message || 'Invalid login credentials.',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const profile = await userRepo.findUserById(supabaseAdmin, data.user.id);
  if (!profile.is_active) {
    throw new AppError('Account is deactivated. Contact support.', 403, 'ACCOUNT_INACTIVE');
  }

  if (isShopkeeperPortal) {
    if (profile.role !== 'shopkeeper') {
      throw new AppError(
        'Your shop registration is not approved yet. Use the username and password sent to your Notifications after Admin approval.',
        403,
        'SHOPKEEPER_NOT_APPROVED'
      );
    }
    const shop = await shopRepo.findShopByUserId(supabaseAdmin, profile.user_id);
    if (!shop || shop.status !== 'active') {
      throw new AppError(
        shop?.status === 'inactive'
          ? 'Your shop has been marked inactive by Admin.'
          : 'Your shop is awaiting Admin approval.',
        403,
        'SHOP_NOT_ACTIVE'
      );
    }
  }

  return {
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
    expiresAt: data.session.expires_at,
    user: profile,
  };
}

export async function forgotPassword(email) {
  const publicClient = createSupabaseUserClient();
  const { error } = await publicClient.auth.resetPasswordForEmail(String(email).trim().toLowerCase());
  if (error) {
    throw new AppError(error.message, 400, 'RESET_PASSWORD_FAILED');
  }
  return { sent: true };
}

export async function updateProfile(supabaseAdmin, userId, payload) {
  const updates = {};
  if (payload.fullname !== undefined) updates.fullname = String(payload.fullname).trim();
  if (payload.phone !== undefined) updates.phone = String(payload.phone).replace(/\D/g, '').slice(-10);
  if (payload.address !== undefined) updates.address = String(payload.address).trim();
  if (payload.photo !== undefined) updates.photo = payload.photo;
  if (payload.pincode !== undefined) updates.pincode = payload.pincode || null;
  if (payload.notificationStatus !== undefined) {
    updates.notification_status = Boolean(payload.notificationStatus);
  }
  return userRepo.updateUserById(supabaseAdmin, userId, updates);
}

export async function changePassword(
  supabaseAdmin,
  userId,
  { email, currentPassword, newPassword }
) {
  if (!currentPassword) {
    throw new AppError('Current password is required.', 400, 'VALIDATION_ERROR');
  }
  if (!newPassword || String(newPassword).length < 6) {
    throw new AppError('New password must be at least 6 characters.', 400, 'VALIDATION_ERROR');
  }

  const publicClient = createSupabaseUserClient();
  const { data: verified, error: verifyError } = await publicClient.auth.signInWithPassword({
    email: String(email || '').trim().toLowerCase(),
    password: String(currentPassword),
  });
  if (verifyError || !verified?.user || verified.user.id !== userId) {
    throw new AppError('Current password is incorrect.', 401, 'INVALID_CURRENT_PASSWORD');
  }

  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password: newPassword });
  if (error) {
    throw new AppError(error.message, 400, 'PASSWORD_UPDATE_FAILED');
  }

  const { data: refreshed } = await publicClient.auth.signInWithPassword({
    email: String(email || '').trim().toLowerCase(),
    password: String(newPassword),
  });

  return {
    updated: true,
    ...(refreshed?.session
      ? {
          accessToken: refreshed.session.access_token,
          refreshToken: refreshed.session.refresh_token,
          expiresAt: refreshed.session.expires_at,
        }
      : {}),
  };
}

export async function getNotifications(supabaseAdmin, userId, unreadOnly = false) {
  return financeRepo.listNotificationsForUser(supabaseAdmin, userId, unreadOnly);
}

export async function readNotification(supabaseAdmin, id, userId) {
  return financeRepo.markNotificationRead(supabaseAdmin, id, userId);
}

export async function removeNotification(supabaseAdmin, id, userId) {
  return financeRepo.deleteNotification(supabaseAdmin, id, userId);
}
