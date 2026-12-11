import { createContext, useContext, useState } from 'react';

const PINCODE_STORAGE_KEY = 'freshcart-pincode';
const PincodeContext = createContext(null);

function getInitialPincode() {
  if (typeof window === 'undefined') return '';
  return window.sessionStorage?.getItem(PINCODE_STORAGE_KEY) || '';
}

export function PincodeProvider({ children, initialPincode = '' }) {
  const [pincode, setPincodeState] = useState(() => initialPincode || getInitialPincode());

  const setPincode = (nextPincode) => {
    setPincodeState(nextPincode);
    try {
      if (nextPincode) {
        window.sessionStorage?.setItem(PINCODE_STORAGE_KEY, nextPincode);
      } else {
        window.sessionStorage?.removeItem(PINCODE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  const clearPincode = () => setPincode('');

  return (
    <PincodeContext.Provider value={{ pincode, setPincode, clearPincode }}>
      {children}
    </PincodeContext.Provider>
  );
}

export function usePincode() {
  const ctx = useContext(PincodeContext);
  const [fallbackPincode, setFallbackPincode] = useState('');

  if (ctx) {
    return ctx;
  }

  return {
    pincode: fallbackPincode,
    setPincode: (next) => setFallbackPincode(next),
    clearPincode: () => setFallbackPincode(''),
  };
}
