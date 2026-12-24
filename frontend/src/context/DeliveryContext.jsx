'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createAdminDeliveryPartnerApi,
  deleteAdminDeliveryPartnerApi,
  getAdminDeliveryPartnersApi,
  updateAdminDeliveryPartnerApi,
  updateAdminDeliveryPartnerStatusApi,
} from '../apiService/adminApi';
import {
  clearAccessToken,
  getAccessToken,
} from '../apiService/apiClient';
import {
  changePasswordApi,
  deleteNotificationApi,
  listNotificationsApi,
  loginApi,
  logoutApi,
  markNotificationReadApi,
  updateProfileApi,
} from '../apiService/authApi';
import {
  confirmDeliveryDropApi,
  confirmDeliveryPickupApi,
  getDeliveryEarningsApi,
  getDeliveryProfileApi,
  listDeliveryAssignmentsApi,
  registerDeliveryPartnerApi,
  respondDeliveryAssignmentApi,
  updateDeliveryProfileApi,
} from '../apiService/deliveryApi';
import { uploadFileApi } from '../apiService/uploadApi';

const EMPTY_PARTNER_PROFILE = {
  id: '',
  name: '',
  username: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  vehicleType: '',
  vehicleNumber: '',
  licenseNumber: '',
  availability: 'available',
  verificationStatus: 'pending',
  notificationsEnabled: true,
};

const DeliveryContext = createContext(null);

const DELIVERY_STATE_KEY = 'freshcart-delivery-state';

function buildPartnerCredentials(item) {
  const base =
    (item.name || 'rider')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 10) || 'rider';
  const suffix = String(item.id).replace(/[^a-z0-9]/gi, '').slice(-4) || '1001';
  return {
    username: item.username || `rider_${base}_${suffix}`,
    generatedPassword: item.generatedPassword || `Rider@${suffix}`,
  };
}

function getDefaultDeliveryState() {
  return {
    partnerProfile: EMPTY_PARTNER_PROFILE,
    partnerRequests: [],
    submittedRequestId: null,
    loggedInPartnerEmail: '',
    partnerNotifications: [],
    pendingRequests: [],
    assignedOrders: [],
    completedOrders: [],
  };
}

function loadDeliveryState() {
  const fallback = getDefaultDeliveryState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage?.getItem(DELIVERY_STATE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      partnerProfile: parsed.partnerProfile || EMPTY_PARTNER_PROFILE,
      partnerRequests: Array.isArray(parsed.partnerRequests) ? parsed.partnerRequests : [],
      submittedRequestId: parsed.submittedRequestId || null,
      loggedInPartnerEmail: parsed.loggedInPartnerEmail || '',
      partnerNotifications: Array.isArray(parsed.partnerNotifications)
        ? parsed.partnerNotifications
        : [],
      pendingRequests: Array.isArray(parsed.pendingRequests) ? parsed.pendingRequests : [],
      assignedOrders: Array.isArray(parsed.assignedOrders) ? parsed.assignedOrders : [],
      completedOrders: Array.isArray(parsed.completedOrders) ? parsed.completedOrders : [],
    };
  } catch {
    return fallback;
  }
}

export function DeliveryProvider({ children }) {
  const [state, setState] = useState(getDefaultDeliveryState);
  const [deliveryHydrated, setDeliveryHydrated] = useState(false);
  const [backendNotifications, setBackendNotifications] = useState([]);
  const [deliveryLoading, setDeliveryLoading] = useState(false);

  const persistState = useCallback((nextOrUpdater) => {
    setState((prev) => {
      const nextState =
        typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
      try {
        window.sessionStorage?.setItem(DELIVERY_STATE_KEY, JSON.stringify(nextState));
      } catch {
        // Ignore storage errors
      }
      return nextState;
    });
  }, []);

  const syncDeliveryBackendData = useCallback(async () => {
    if (!getAccessToken('delivery_partner')) return;
    setDeliveryLoading(true);
    try {
      const [profileRes, assignmentsRes, notificationsRes] = await Promise.allSettled([
        getDeliveryProfileApi(),
        listDeliveryAssignmentsApi(),
        listNotificationsApi('delivery_partner'),
      ]);

      const fetchedProfile = profileRes.status === 'fulfilled' ? profileRes.value : null;
      const fetchedAssignments =
        assignmentsRes.status === 'fulfilled' && Array.isArray(assignmentsRes.value)
          ? assignmentsRes.value
          : null;
      const fetchedNotifs =
        notificationsRes.status === 'fulfilled' && Array.isArray(notificationsRes.value)
          ? notificationsRes.value
          : null;

      if (fetchedNotifs) {
        setBackendNotifications(fetchedNotifs);
      }

      if (fetchedProfile || fetchedAssignments) {
        persistState((prev) => {
          const nextProfile = fetchedProfile
            ? { ...prev.partnerProfile, ...fetchedProfile }
            : prev.partnerProfile;

          const pendingRequests = fetchedAssignments
            ? fetchedAssignments.filter((a) => a.assignmentStatus === 'pending_acceptance')
            : prev.pendingRequests;
          const assignedOrders = fetchedAssignments
            ? fetchedAssignments.filter((a) =>
                ['assigned', 'picked_up', 'out_for_delivery'].includes(a.assignmentStatus)
              )
            : prev.assignedOrders;
          const completedOrders = fetchedAssignments
            ? fetchedAssignments.filter((a) => a.assignmentStatus === 'completed')
            : prev.completedOrders;

          let nextRequests = prev.partnerRequests;
          if (fetchedProfile) {
            const exists = prev.partnerRequests.some(
              (r) =>
                r.id === fetchedProfile.id ||
                (r.email &&
                  fetchedProfile.email &&
                  r.email.toLowerCase() === fetchedProfile.email.toLowerCase()) ||
                (r.username &&
                  fetchedProfile.username &&
                  r.username.toLowerCase() === fetchedProfile.username.toLowerCase())
            );
            nextRequests = exists
              ? prev.partnerRequests.map((r) =>
                  r.id === fetchedProfile.id ||
                  (r.username && r.username === fetchedProfile.username)
                    ? { ...r, ...fetchedProfile, status: fetchedProfile.status || 'active' }
                    : r
                )
              : [{ ...fetchedProfile, status: fetchedProfile.status || 'active' }, ...prev.partnerRequests];
          }

          return {
            ...prev,
            partnerProfile: nextProfile,
            partnerRequests: nextRequests,
            pendingRequests,
            assignedOrders,
            completedOrders,
          };
        });
      }
    } finally {
      setDeliveryLoading(false);
    }
  }, [persistState]);

  useEffect(() => {
    setState(loadDeliveryState());
    setDeliveryHydrated(true);
    if (getAccessToken('delivery_partner')) {
      syncDeliveryBackendData();
    }
    const handleFocus = () => {
      if (getAccessToken('delivery_partner')) {
        syncDeliveryBackendData();
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [syncDeliveryBackendData]);

  const [adminPartnersLoading, setAdminPartnersLoading] = useState(false);

  const refreshAdminDeliveryPartners = useCallback(async (statusFilter = '') => {
    if (!getAccessToken('admin')) return { ok: true, mode: 'mock' };
    setAdminPartnersLoading(true);
    try {
      const deliveryPartners = await getAdminDeliveryPartnersApi(statusFilter);
      setState((prev) => {
        const nextState = { ...prev, partnerRequests: deliveryPartners };
        try {
          window.sessionStorage?.setItem(DELIVERY_STATE_KEY, JSON.stringify(nextState));
        } catch {
          // Ignore storage errors
        }
        return nextState;
      });
      return { ok: true, mode: 'backend', deliveryPartners };
    } catch (err) {
      if (err?.isNetworkUnavailable) return { ok: true, mode: 'mock' };
      return { ok: false, error: err?.message || 'Failed to load delivery partners.' };
    } finally {
      setAdminPartnersLoading(false);
    }
  }, []);

  const applyApprovalWithNotification = (requests, notifications, id, updates = {}) => {
    let generatedNotification = null;

    const nextRequests = requests.map((item) => {
      if (item.id !== id) return item;
      const nextStatus = updates.status ?? 'active';
      const becameActive = nextStatus === 'active' && item.status !== 'active';

      if (!becameActive) {
        return { ...item, ...updates, status: nextStatus };
      }

      const creds = buildPartnerCredentials(item);
      const updated = {
        ...item,
        ...updates,
        status: 'active',
        username: creds.username,
        generatedPassword: creds.generatedPassword,
      };

      generatedNotification = {
        id: `dp-notif-${Date.now()}-${id}`,
        type: 'delivery_approval',
        recipientEmail: (item.submittedByEmail || item.email || '').toLowerCase(),
        partnerId: item.id,
        partnerName: updated.name,
        username: creds.username,
        password: creds.generatedPassword,
        title: `Delivery Partner Approved — ${updated.name}`,
        message: `Your delivery partner request has been approved by Admin. Sign in at /delivery/login using Username: ${creds.username} and Password: ${creds.generatedPassword}.`,
        createdAt: new Date().toISOString().slice(0, 10),
        read: false,
      };

      return updated;
    });

    const nextNotifications = generatedNotification
      ? [generatedNotification, ...notifications]
      : notifications;

    return { nextRequests, nextNotifications };
  };

  const submitDeliveryRequest = async ({
    name,
    phone,
    email,
    submittedByEmail = '',
    address,
    city,
    pincode,
    vehicleType,
    vehicleNumber,
    licenseNumber,
    photoName = '',
    documentName = '',
    photoFile = null,
    documentFile = null,
  }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

    if (getAccessToken('customer')) {
      try {
        const documents = [];
        if (photoFile) {
          const uploadedPhoto = await uploadFileApi(photoFile, {
            folder: 'profiles',
            role: 'customer',
          });
          if (uploadedPhoto?.publicUrl || uploadedPhoto?.path) {
            documents.push({
              documentType: 'partner_photo',
              fileName: photoFile.name || photoName || 'partner-photo.png',
              fileUrl: uploadedPhoto.publicUrl || uploadedPhoto.path,
            });
          }
        }
        if (documentFile) {
          const uploadedDoc = await uploadFileApi(documentFile, {
            folder: 'documents',
            role: 'customer',
          });
          if (uploadedDoc?.publicUrl || uploadedDoc?.path) {
            documents.push({
              documentType: 'driving_license',
              documentNumber: licenseNumber.trim().toUpperCase(),
              fileName: documentFile.name || documentName || 'license.pdf',
              fileUrl: uploadedDoc.publicUrl || uploadedDoc.path,
            });
          }
        }

        const created = await registerDeliveryPartnerApi({
          name: name.trim(),
          phone: cleanPhone,
          email: normalizedEmail,
          address: (address || '').trim(),
          city: city.trim(),
          pincode: (pincode || '').trim(),
          vehicleType,
          vehicleNumber: vehicleNumber.trim().toUpperCase(),
          licenseNumber: licenseNumber.trim().toUpperCase(),
          documents,
        });

        const entry = {
          ...(created || {}),
          id: created?.id || `dreq-${Date.now()}`,
          name: created?.name || name.trim(),
          phone: created?.phone || cleanPhone,
          email: created?.email || normalizedEmail,
          submittedByEmail: (submittedByEmail || normalizedEmail).trim().toLowerCase(),
          address: (address || '').trim(),
          city: created?.city || city.trim(),
          pincode: created?.pincode || (pincode || '').trim(),
          vehicleType: created?.vehicleType || vehicleType,
          vehicleNumber: created?.vehicleNumber || vehicleNumber.trim().toUpperCase(),
          licenseNumber: created?.licenseNumber || licenseNumber.trim().toUpperCase(),
          photoName,
          documentName,
          status: created?.status || 'pending',
        };

        persistState((prev) => ({
          ...prev,
          partnerRequests: [entry, ...prev.partnerRequests],
          submittedRequestId: entry.id,
        }));
        return { ok: true, request: entry };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not submit delivery partner registration.' };
        }
      }
    }

    const id = `dreq-${Date.now()}`;
    const cleanCity = `${city.trim()}${pincode ? ` (${pincode.trim()})` : ''}`;

    const newEntry = {
      id,
      name: name.trim(),
      phone: cleanPhone,
      email: normalizedEmail,
      submittedByEmail: (submittedByEmail || normalizedEmail).trim().toLowerCase(),
      address: (address || '').trim(),
      city: cleanCity,
      pincode: (pincode || '').trim(),
      vehicleType,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      licenseNumber: licenseNumber.trim().toUpperCase(),
      photoName,
      documentName,
      status: 'pending',
    };

    persistState((prev) => ({
      ...prev,
      partnerRequests: [newEntry, ...prev.partnerRequests],
      submittedRequestId: id,
    }));
    return newEntry;
  };

  const approvePartnerRequest = async (id) => {
    if (getAccessToken('admin')) {
      try {
        const updated = await updateAdminDeliveryPartnerStatusApi(id, 'active');
        persistState({
          ...state,
          partnerRequests: state.partnerRequests.map((item) =>
            item.id === id ? updated : item
          ),
        });
        return { ok: true, partner: updated };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not approve delivery partner.' };
        }
      }
    }

    const { nextRequests, nextNotifications } = applyApprovalWithNotification(
      state.partnerRequests,
      state.partnerNotifications,
      id,
      { status: 'active' }
    );
    persistState({
      ...state,
      partnerRequests: nextRequests,
      partnerNotifications: nextNotifications,
    });
    return { ok: true };
  };

  const updatePartnerRequest = async (id, updates) => {
    if (getAccessToken('admin')) {
      try {
        const isStatusOnly =
          Object.keys(updates).length === 1 && updates.status !== undefined;
        const updated = isStatusOnly
          ? await updateAdminDeliveryPartnerStatusApi(id, updates.status)
          : await updateAdminDeliveryPartnerApi(id, {
              name: updates.name,
              phone: updates.phone,
              city: updates.city,
              pincode: updates.pincode,
              vehicleType: updates.vehicleType,
              vehicleNumber: updates.vehicleNumber,
              licenseNumber: updates.licenseNumber,
              status: updates.status,
            });
        persistState({
          ...state,
          partnerRequests: state.partnerRequests.map((item) =>
            item.id === id ? updated : item
          ),
        });
        return { ok: true, partner: updated };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update delivery partner.' };
        }
      }
    }

    const { nextRequests, nextNotifications } = applyApprovalWithNotification(
      state.partnerRequests,
      state.partnerNotifications,
      id,
      updates
    );
    persistState({
      ...state,
      partnerRequests: nextRequests,
      partnerNotifications: nextNotifications,
    });
    return { ok: true };
  };

  const addPartnerDirect = async ({
    name,
    email = '',
    phone = '',
    city,
    pincode = '',
    vehicleType = 'EV Scooter',
    vehicleNumber = '',
    licenseNumber = '',
    status = 'active',
  }) => {
    if (getAccessToken('admin')) {
      try {
        const { deliveryPartner, tempPassword } = await createAdminDeliveryPartnerApi({
          name: name.trim(),
          email: email.trim(),
          phone,
          city: city.trim(),
          pincode: pincode.trim(),
          vehicleType,
          vehicleNumber: vehicleNumber.trim(),
          licenseNumber: licenseNumber.trim(),
          status,
        });
        persistState({
          ...state,
          partnerRequests: [deliveryPartner, ...state.partnerRequests],
        });
        return { ok: true, partner: deliveryPartner, tempPassword };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not add delivery partner.' };
        }
      }
    }

    const entry = {
      id: `dp-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: String(phone).replace(/\D/g, '').slice(-10),
      city: city.trim(),
      pincode: pincode.trim(),
      vehicleType,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      licenseNumber: licenseNumber.trim().toUpperCase(),
      status: status || 'active',
    };
    persistState({
      ...state,
      partnerRequests: [entry, ...state.partnerRequests],
    });
    return { ok: true, partner: entry };
  };

  const removePartnerRequest = async (id) => {
    if (getAccessToken('admin')) {
      try {
        await deleteAdminDeliveryPartnerApi(id);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not remove delivery partner.' };
        }
      }
    }

    persistState({
      ...state,
      partnerRequests: state.partnerRequests.filter((item) => item.id !== id),
      submittedRequestId:
        state.submittedRequestId === id ? null : state.submittedRequestId,
    });
    return { ok: true };
  };

  const markPartnerNotificationRead = (notifId) => {
    persistState({
      ...state,
      partnerNotifications: state.partnerNotifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n
      ),
    });
  };

  const dismissPartnerNotification = (notifId) => {
    persistState({
      ...state,
      partnerNotifications: state.partnerNotifications.filter((n) => n.id !== notifId),
    });
  };

  const loginDeliveryPartner = ({ identifier, email, password = '' }) => {
    const rawId = (identifier || email || '').trim().toLowerCase();
    const matched = state.partnerRequests.find(
      (item) =>
        (item.username && item.username.toLowerCase() === rawId) ||
        (item.email && item.email.toLowerCase() === rawId)
    );

    if (matched && matched.generatedPassword && password !== matched.generatedPassword) {
      return { ok: false, reason: 'invalid_password', partner: matched };
    }

    const identityKey = matched ? matched.email || matched.username : rawId;
    const nextProfile = matched
      ? {
          ...state.partnerProfile,
          name: matched.name || state.partnerProfile.name,
          username: matched.username || state.partnerProfile.username,
          email: matched.email || state.partnerProfile.email,
          phone: matched.phone || state.partnerProfile.phone,
          address: matched.address || state.partnerProfile.address,
          city: matched.city || state.partnerProfile.city,
          vehicleType: matched.vehicleType || state.partnerProfile.vehicleType,
          vehicleNumber: matched.vehicleNumber || state.partnerProfile.vehicleNumber,
          licenseNumber: matched.licenseNumber || state.partnerProfile.licenseNumber,
        }
      : state.partnerProfile;

    persistState({
      ...state,
      loggedInPartnerEmail: identityKey,
      partnerProfile: nextProfile,
    });

    if (matched && matched.status === 'active') {
      return { ok: true, partner: matched };
    }
    return {
      ok: false,
      reason: matched?.status || 'unregistered',
      partner: matched || null,
    };
  };

  const loginDeliveryPartnerWithBackend = async ({ identifier, email, password = '' }) => {
    const rawId = (identifier || email || '').trim();
    try {
      const data = await loginApi({
        identifier: rawId,
        password,
        role: 'delivery_partner',
        portal: 'delivery_partner',
      });
      const user = data?.user;
      if (user?.role === 'delivery_partner') {
        const cleanEmail = (user.email || rawId).toLowerCase();
        persistState((prev) => {
          const exists = prev.partnerRequests.some(
            (item) =>
              item.email?.toLowerCase() === cleanEmail ||
              (user.username && item.username?.toLowerCase() === user.username.toLowerCase())
          );
          const nextRequests = exists
            ? prev.partnerRequests.map((item) =>
                item.email?.toLowerCase() === cleanEmail ? { ...item, status: 'active' } : item
              )
            : [
                {
                  id: user.user_id,
                  name: user.fullname,
                  email: cleanEmail,
                  username: user.username,
                  phone: user.phone,
                  status: 'active',
                },
                ...prev.partnerRequests,
              ];
          return {
            ...prev,
            partnerRequests: nextRequests,
            loggedInPartnerEmail: cleanEmail,
            partnerProfile: {
              ...prev.partnerProfile,
              name: user.fullname || prev.partnerProfile.name,
              username: user.username || prev.partnerProfile.username,
              email: cleanEmail,
              phone: user.phone || prev.partnerProfile.phone,
              address: user.address || prev.partnerProfile.address,
              photoUrl: user.photo || prev.partnerProfile.photoUrl,
              notificationsEnabled: user.notification_status ?? prev.partnerProfile.notificationsEnabled,
            },
          };
        });
        await syncDeliveryBackendData();
        return { ok: true, mode: 'backend', partner: { email: cleanEmail, status: 'active' } };
      }
      clearAccessToken('delivery_partner');
      persistState((prev) => ({
        ...prev,
        loggedInPartnerEmail: (user?.email || rawId).toLowerCase(),
      }));
      return { ok: false, mode: 'backend', reason: 'pending', partner: null };
    } catch (err) {
      if (err?.isNetworkUnavailable) {
        return loginDeliveryPartner({ identifier, email, password });
      }
      return { ok: false, reason: 'invalid_password', error: err.message };
    }
  };

  const logoutDeliveryPartner = () => {
    const hadToken = Boolean(getAccessToken('delivery_partner'));
    if (hadToken) {
      logoutApi('delivery_partner');
    }
    setBackendNotifications([]);
    persistState((prev) => ({
      ...prev,
      loggedInPartnerEmail: '',
      ...(hadToken
        ? {
            partnerProfile: EMPTY_PARTNER_PROFILE,
            pendingRequests: [],
            assignedOrders: [],
            completedOrders: [],
          }
        : {}),
    }));
  };

  const updatePartnerProfile = async (updates) => {
    const currentEmail = (state.loggedInPartnerEmail || state.partnerProfile.email || '').toLowerCase();
    persistState((prev) => ({
      ...prev,
      partnerProfile: {
        ...prev.partnerProfile,
        ...updates,
      },
      partnerRequests: prev.partnerRequests.map((item) =>
        item.email?.toLowerCase() === currentEmail ||
        item.username?.toLowerCase() === currentEmail
          ? {
              ...item,
              name: updates.name ?? item.name,
              username: updates.username ?? item.username,
              email: updates.email ?? item.email,
              phone: updates.phone ?? item.phone,
              address: updates.address ?? item.address,
              city: updates.city ?? item.city,
              vehicleType: updates.vehicleType ?? item.vehicleType,
              vehicleNumber: updates.vehicleNumber ?? item.vehicleNumber,
              licenseNumber: updates.licenseNumber ?? item.licenseNumber,
            }
          : item
      ),
    }));

    if (getAccessToken('delivery_partner')) {
      try {
        const authPayload = {};
        if (updates.name !== undefined) authPayload.fullname = updates.name;
        if (updates.username !== undefined) authPayload.username = updates.username;
        if (updates.phone !== undefined) authPayload.phone = updates.phone;
        if (updates.address !== undefined) authPayload.address = updates.address;
        if (updates.photoUrl !== undefined) authPayload.photo = updates.photoUrl;
        if (updates.notificationsEnabled !== undefined) {
          authPayload.notificationStatus = Boolean(updates.notificationsEnabled);
        }

        if (Object.keys(authPayload).length > 0) {
          await updateProfileApi(authPayload, 'delivery_partner');
        }

        const partnerPayload = {};
        if (updates.name !== undefined) partnerPayload.name = updates.name;
        if (updates.city !== undefined) partnerPayload.city = updates.city;
        if (updates.pincode !== undefined) partnerPayload.pincode = updates.pincode;
        if (updates.availability !== undefined) partnerPayload.availability = updates.availability;
        if (updates.vehicleType !== undefined) partnerPayload.vehicleType = updates.vehicleType;
        if (updates.vehicleNumber !== undefined) partnerPayload.vehicleNumber = updates.vehicleNumber;
        if (updates.licenseNumber !== undefined) partnerPayload.licenseNumber = updates.licenseNumber;
        if (updates.phone !== undefined) partnerPayload.phone = updates.phone;

        if (Object.keys(partnerPayload).length > 0) {
          const updated = await updateDeliveryProfileApi(partnerPayload);
          if (updated) {
            persistState((prev) => ({
              ...prev,
              partnerProfile: { ...prev.partnerProfile, ...updated },
            }));
          }
        }
        return { ok: true };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not update profile.' };
        }
      }
    }
    return { ok: true };
  };

  const changeDeliveryPassword = async ({ currentPassword, newPassword }) => {
    if (getAccessToken('delivery_partner')) {
      try {
        await changePasswordApi({ currentPassword, newPassword }, 'delivery_partner');
        return { ok: true, mode: 'backend' };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Unable to change password.' };
        }
      }
    }
    return { ok: true, mode: 'mock' };
  };

  const respondToDeliveryRequest = async (idOrAssignmentId, action) => {
    const target =
      state.pendingRequests.find(
        (o) => o.id === idOrAssignmentId || o.assignmentId === idOrAssignmentId
      ) || null;
    if (!target) {
      return { ok: false, error: 'Delivery request not found.' };
    }

    if (getAccessToken('delivery_partner')) {
      try {
        await respondDeliveryAssignmentApi(target.assignmentId || idOrAssignmentId, action);
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          if (err?.status === 409) {
            await syncDeliveryBackendData();
          }
          return { ok: false, error: err?.message || 'Could not submit delivery request response.' };
        }
      }
    }

    persistState((prev) => ({
      ...prev,
      pendingRequests: prev.pendingRequests.filter(
        (o) => o.id !== target.id && o.assignmentId !== target.assignmentId
      ),
      assignedOrders:
        action === 'accept'
          ? [
              {
                ...target,
                assignmentStatus: 'assigned',
                status: target.status === 'pending_acceptance' ? 'packed' : target.status,
              },
              ...prev.assignedOrders,
            ]
          : prev.assignedOrders,
    }));
    return { ok: true, action };
  };

  const confirmOrderPickup = async (orderId, pickupNotes = '') => {
    const target = state.assignedOrders.find(
      (o) => o.id === orderId || o.assignmentId === orderId
    );
    if (!target) {
      return { ok: false, error: 'Order not found in assigned queue.' };
    }
    if (target.status === 'picked_up' || target.status === 'out_for_delivery') {
      return { ok: false, error: `Order ${orderId} pickup is already confirmed.` };
    }

    let nextStatus = 'picked_up';
    if (getAccessToken('delivery_partner')) {
      try {
        const updated = await confirmDeliveryPickupApi(
          target.assignmentId || orderId,
          pickupNotes
        );
        nextStatus = updated?.assignment_status || 'out_for_delivery';
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not confirm order pickup.' };
        }
      }
    }

    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    persistState((prev) => ({
      ...prev,
      assignedOrders: prev.assignedOrders.map((order) =>
        order.id === target.id || order.assignmentId === target.assignmentId
          ? {
              ...order,
              assignmentStatus: nextStatus,
              status: nextStatus,
              pickedUpAt: timeLabel,
              pickupNotes: pickupNotes.trim(),
            }
          : order
      ),
    }));

    return { ok: true, status: nextStatus };
  };

  const updateAssignedOrderStatus = (orderId, nextStatus) => {
    const target = state.assignedOrders.find(
      (o) => o.id === orderId || o.assignmentId === orderId
    );
    if (!target) {
      return { ok: false, error: 'Assigned order not found.' };
    }

    persistState((prev) => ({
      ...prev,
      assignedOrders: prev.assignedOrders.map((order) =>
        order.id === target.id ? { ...order, status: nextStatus } : order
      ),
    }));
    return { ok: true, status: nextStatus };
  };

  const confirmOrderDelivery = async (orderId, { proofNote = '', codCollected = true } = {}) => {
    const target = state.assignedOrders.find(
      (o) => o.id === orderId || o.assignmentId === orderId
    );
    if (!target) {
      return { ok: false, error: 'Order not found in assigned deliveries.' };
    }
    if (target.codAmount > 0 && !codCollected) {
      return {
        ok: false,
        error: `Confirm Cash on Delivery collection of ₹${target.codAmount} first.`,
      };
    }

    if (getAccessToken('delivery_partner')) {
      try {
        await confirmDeliveryDropApi(target.assignmentId || orderId, {
          codCollected: target.codAmount > 0 ? codCollected : true,
          deliveryProofNote: proofNote.trim(),
        });
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Could not complete delivery.' };
        }
      }
    }

    const deliveredTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const date = new Date().toISOString().slice(0, 10);
    const shortArea =
      target.deliveryAddress.split(',').slice(-2, -1)[0]?.trim() || 'Customer Location';

    const completedEntry = {
      id: target.id,
      assignmentId: target.assignmentId,
      orderId: target.orderId,
      date,
      route: `${target.shopName} -> ${shortArea}`,
      shopName: target.shopName,
      shopContact: target.shopContact,
      shopPhone: target.shopPhone,
      pickupAddress: target.pickupAddress,
      customerName: target.customerName,
      customerPhone: target.customerPhone,
      deliveryAddress: target.deliveryAddress,
      distanceKm: target.distanceKm,
      paymentMethod: target.paymentMethod,
      orderTotal: target.orderTotal,
      baseFee: target.baseFee,
      distanceBonus: target.distanceBonus,
      tip: target.tip,
      earning: target.payout,
      assignmentStatus: 'completed',
      status: 'completed',
      pickedUpAt: target.pickedUpAt || deliveredTime,
      deliveredAt: deliveredTime,
      proofNote: proofNote.trim(),
      items: target.items,
    };

    persistState((prev) => ({
      ...prev,
      assignedOrders: prev.assignedOrders.filter(
        (order) => order.id !== target.id && order.assignmentId !== target.assignmentId
      ),
      completedOrders: [completedEntry, ...prev.completedOrders],
    }));

    return { ok: true, completedOrder: completedEntry };
  };

  const refreshDeliveryOrders = useCallback(
    async (statusFilter = '') => {
      if (!getAccessToken('delivery_partner')) return { ok: true, mode: 'mock' };
      try {
        const list = await listDeliveryAssignmentsApi(statusFilter);
        if (!statusFilter) {
          persistState((prev) => ({
            ...prev,
            pendingRequests: list.filter((a) => a.assignmentStatus === 'pending_acceptance'),
            assignedOrders: list.filter((a) =>
              ['assigned', 'picked_up', 'out_for_delivery'].includes(a.assignmentStatus)
            ),
            completedOrders: list.filter((a) => a.assignmentStatus === 'completed'),
          }));
        }
        return { ok: true, assignments: list };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Failed to load delivery assignments.' };
        }
        return { ok: true, mode: 'mock' };
      }
    },
    [persistState]
  );

  const fetchDeliveryEarnings = useCallback(async ({ from = '', to = '' } = {}) => {
    if (getAccessToken('delivery_partner')) {
      try {
        const report = await getDeliveryEarningsApi({ from, to });
        return { ok: true, report };
      } catch (err) {
        if (!err?.isNetworkUnavailable) {
          return { ok: false, error: err?.message || 'Failed to load delivery earnings.' };
        }
      }
    }
    const filtered = state.completedOrders.filter((o) => {
      if (from && o.date < from) return false;
      if (to && o.date > to) return false;
      return true;
    });
    const totalEarnings = filtered.reduce((s, o) => s + Number(o.earning || 0), 0);
    const totalTips = filtered.reduce((s, o) => s + Number(o.tip || 0), 0);
    return {
      ok: true,
      report: {
        completedCount: filtered.length,
        totalEarnings,
        totalTips,
        deliveries: filtered,
      },
    };
  }, [state.completedOrders]);

  const markBackendNotificationRead = async (notifId) => {
    setBackendNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, is_read: true, read: true } : n))
    );
    if (getAccessToken('delivery_partner')) {
      try {
        await markNotificationReadApi(notifId, 'delivery_partner');
      } catch {
        // Optimistic UI update
      }
    }
  };

  const deleteBackendNotification = async (notifId) => {
    setBackendNotifications((prev) => prev.filter((n) => n.id !== notifId));
    if (getAccessToken('delivery_partner')) {
      try {
        await deleteNotificationApi(notifId, 'delivery_partner');
      } catch {
        // Optimistic UI update
      }
    }
  };

  const getOrderById = (orderId) => {
    return (
      state.pendingRequests.find((o) => o.id === orderId || o.assignmentId === orderId) ||
      state.assignedOrders.find((o) => o.id === orderId || o.assignmentId === orderId) ||
      state.completedOrders.find((o) => o.id === orderId || o.assignmentId === orderId) ||
      null
    );
  };

  const earningsSummary = useMemo(() => {
    const completed = state.completedOrders;
    const totalEarnings = completed.reduce((sum, o) => sum + (o.earning || 0), 0);
    const baseTotal = completed.reduce((sum, o) => sum + (o.baseFee || 0), 0);
    const bonusTotal = completed.reduce((sum, o) => sum + (o.distanceBonus || 0), 0);
    const tipTotal = completed.reduce((sum, o) => sum + (o.tip || 0), 0);
    const avgPerDelivery =
      completed.length > 0 ? Number((totalEarnings / completed.length).toFixed(2)) : 0;

    return {
      totalEarnings,
      baseTotal,
      bonusTotal,
      tipTotal,
      avgPerDelivery,
      completedCount: completed.length,
    };
  }, [state.completedOrders]);

  const submittedRequest =
    state.partnerRequests.find((item) => item.id === state.submittedRequestId) || null;

  const loggedInPartner = state.loggedInPartnerEmail
    ? state.partnerRequests.find(
        (item) =>
          (item.email &&
            item.email.toLowerCase() === state.loggedInPartnerEmail.toLowerCase()) ||
          (item.username &&
            item.username.toLowerCase() === state.loggedInPartnerEmail.toLowerCase())
      ) || null
    : null;

  const isDeliveryAuthenticated = Boolean(state.loggedInPartnerEmail);

  const isDeliveryApproved = Boolean(
    isDeliveryAuthenticated && loggedInPartner && loggedInPartner.status === 'active'
  );

  return (
    <DeliveryContext.Provider
      value={{
        partnerRequests: state.partnerRequests,
        submittedRequest,
        loggedInPartnerEmail: state.loggedInPartnerEmail,
        loggedInPartner,
        isDeliveryAuthenticated,
        isDeliveryApproved,
        deliveryHydrated,
        deliveryLoading,
        partnerNotifications: state.partnerNotifications,
        backendNotifications,
        adminPartnersLoading,
        refreshAdminDeliveryPartners,
        syncDeliveryBackendData,
        refreshDeliveryOrders,
        fetchDeliveryEarnings,
        markBackendNotificationRead,
        deleteBackendNotification,
        submitDeliveryRequest,
        approvePartnerRequest,
        updatePartnerRequest,
        addPartnerDirect,
        removePartnerRequest,
        markPartnerNotificationRead,
        dismissPartnerNotification,
        loginDeliveryPartner,
        loginDeliveryPartnerWithBackend,
        logoutDeliveryPartner,
        partnerProfile: state.partnerProfile,
        updatePartnerProfile,
        changeDeliveryPassword,
        pendingRequests: state.pendingRequests,
        assignedOrders: state.assignedOrders,
        completedOrders: state.completedOrders,
        getOrderById,
        respondToDeliveryRequest,
        confirmOrderPickup,
        updateAssignedOrderStatus,
        confirmOrderDelivery,
        earningsSummary,
      }}
    >
      {children}
    </DeliveryContext.Provider>
  );
}

export function useDelivery() {
  return useContext(DeliveryContext);
}
