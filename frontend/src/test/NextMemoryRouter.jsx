import { createContext, useCallback, useContext, useMemo, useState } from 'react';

export const TestRouterContext = createContext(null);

function parseUrl(raw = '/') {
  const str = String(raw || '/');
  const [pathnamePart, searchPart = ''] = str.split('?');
  return {
    pathname: pathnamePart || '/',
    search: searchPart,
  };
}

export function NextMemoryRouter({ initialEntries = ['/'], children }) {
  const [location, setLocation] = useState(() => parseUrl(initialEntries[0] || '/'));
  const [params, setParams] = useState({});

  const push = useCallback((href) => {
    setLocation(parseUrl(href));
  }, []);

  const replace = useCallback((href) => {
    setLocation(parseUrl(href));
  }, []);

  const back = useCallback(() => {}, []);

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);

  const value = useMemo(
    () => ({
      pathname: location.pathname,
      searchParams,
      params,
      setParams,
      push,
      replace,
      back,
    }),
    [location.pathname, searchParams, params, push, replace, back]
  );

  return <TestRouterContext.Provider value={value}>{children}</TestRouterContext.Provider>;
}

export function TestRouteParamsProvider({ params, children }) {
  const ctx = useContext(TestRouterContext);
  const value = useMemo(
    () => (ctx ? { ...ctx, params: params || {} } : { pathname: '/', searchParams: new URLSearchParams(), params: params || {}, push: () => {}, replace: () => {}, back: () => {} }),
    [ctx, params]
  );
  return <TestRouterContext.Provider value={value}>{children}</TestRouterContext.Provider>;
}
