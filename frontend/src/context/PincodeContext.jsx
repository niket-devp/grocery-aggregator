'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const PINCODE_STORAGE_KEY = 'freshcart-pincode';
const LOCATION_STORAGE_KEY = 'freshcart-location-details';
const PincodeContext = createContext(null);

function getInitialPincode() {
  if (typeof window === 'undefined') return '';
  return window.sessionStorage?.getItem(PINCODE_STORAGE_KEY) || '';
}

function getInitialLocationDetails() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage?.getItem(LOCATION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function PincodeProvider({ children, initialPincode = '' }) {
  const [pincode, setPincodeState] = useState(() => initialPincode || '');
  const [locationDetails, setLocationDetailsState] = useState(null);

  useEffect(() => {
    if (!initialPincode) {
      const savedPincode = getInitialPincode();
      if (savedPincode) {
        setPincodeState(savedPincode);
      }
    }
    const savedDetails = getInitialLocationDetails();
    if (savedDetails) {
      setLocationDetailsState(savedDetails);
    }
  }, [initialPincode]);

  const setPincode = (nextPincode, details = null) => {
    setPincodeState(nextPincode);
    setLocationDetailsState(details);
    try {
      if (nextPincode) {
        window.sessionStorage?.setItem(PINCODE_STORAGE_KEY, nextPincode);
      } else {
        window.sessionStorage?.removeItem(PINCODE_STORAGE_KEY);
      }

      if (details) {
        window.sessionStorage?.setItem(LOCATION_STORAGE_KEY, JSON.stringify(details));
      } else {
        window.sessionStorage?.removeItem(LOCATION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  const clearPincode = () => setPincode('', null);

  return (
    <PincodeContext.Provider value={{ pincode, locationDetails, setPincode, clearPincode }}>
      {children}
    </PincodeContext.Provider>
  );
}

export function usePincode() {
  const ctx = useContext(PincodeContext);
  const [fallbackPincode, setFallbackPincode] = useState('');
  const [fallbackDetails, setFallbackDetails] = useState(null);

  if (ctx) {
    return ctx;
  }

  return {
    pincode: fallbackPincode,
    locationDetails: fallbackDetails,
    setPincode: (next, details = null) => {
      setFallbackPincode(next);
      setFallbackDetails(details);
    },
    clearPincode: () => {
      setFallbackPincode('');
      setFallbackDetails(null);
    },
  };
}
