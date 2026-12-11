import { createContext, useContext, useState } from 'react';
import { MOCK_SHOPKEEPERS } from '../data/mockData';

const STORAGE_KEY = 'freshcart-shop-access';
const ShopAccessContext = createContext(null);

function loadInitialState() {
  const defaultState = {
    shopRequests: MOCK_SHOPKEEPERS,
    submittedRequestId: null,
  };
  if (typeof window === 'undefined') return defaultState;
  try {
    const raw = window.sessionStorage?.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.shopRequests)) {
      return {
        shopRequests: parsed.shopRequests,
        submittedRequestId: parsed.submittedRequestId || null,
      };
    }
  } catch {
    // Ignore invalid storage data
  }
  return defaultState;
}

export function ShopAccessProvider({ children }) {
  const [state, setState] = useState(loadInitialState);

  const persist = (nextState) => {
    setState(nextState);
    try {
      window.sessionStorage?.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage errors
    }
  };

  const submitShopRequest = ({ name, phone, email, location }) => {
    const id = `req-${Date.now()}`;
    const newEntry = {
      id,
      name: `${name}'s Shop`,
      owner: name,
      phone: `+91 ${phone}`,
      email,
      city: location,
      status: 'pending',
    };

    const nextState = {
      shopRequests: [newEntry, ...state.shopRequests],
      submittedRequestId: id,
    };
    persist(nextState);
    return newEntry;
  };

  const approveShopRequest = (id) => {
    const nextRequests = state.shopRequests.map((item) =>
      item.id === id ? { ...item, status: 'active' } : item
    );
    persist({
      ...state,
      shopRequests: nextRequests,
    });
  };

  const removeShopRequest = (id) => {
    const nextRequests = state.shopRequests.filter((item) => item.id !== id);
    persist({
      shopRequests: nextRequests,
      submittedRequestId: state.submittedRequestId === id ? null : state.submittedRequestId,
    });
  };

  const addShopkeeperDirect = ({ name, owner, city }) => {
    const entry = {
      id: `sk-${Date.now()}`,
      name,
      owner,
      city,
      status: 'active',
    };
    persist({
      ...state,
      shopRequests: [entry, ...state.shopRequests],
    });
  };

  const updateShopRequest = (id, updates) => {
    const nextRequests = state.shopRequests.map((item) =>
      item.id === id ? { ...item, ...updates } : item
    );
    persist({
      ...state,
      shopRequests: nextRequests,
    });
  };

  const submittedRequest =
    state.shopRequests.find((item) => item.id === state.submittedRequestId) || null;

  const isShopkeeperApproved = Boolean(
    submittedRequest && submittedRequest.status === 'active'
  );

  return (
    <ShopAccessContext.Provider
      value={{
        shopRequests: state.shopRequests,
        submittedRequest,
        isShopkeeperApproved,
        submitShopRequest,
        approveShopRequest,
        removeShopRequest,
        addShopkeeperDirect,
        updateShopRequest,
      }}
    >
      {children}
    </ShopAccessContext.Provider>
  );
}

export function useShopAccess() {
  const ctx = useContext(ShopAccessContext);
  if (!ctx) {
    throw new Error('useShopAccess must be used within a ShopAccessProvider');
  }
  return ctx;
}
