import '@testing-library/jest-dom/vitest';
import { createElement, useContext } from 'react';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { TestRouterContext } from './NextMemoryRouter';

vi.mock('next/link', () => ({
  default: function MockNextLink({ href, children, onClick, ...props }) {
    const ctx = useContext(TestRouterContext);
    const resolvedHref = typeof href === 'string' ? href : href?.pathname || '/';
    return createElement(
      'a',
      {
        href: resolvedHref,
        ...props,
        onClick: (e) => {
          onClick?.(e);
          if (!e.defaultPrevented) {
            e.preventDefault();
            ctx?.push(resolvedHref);
          }
        },
      },
      children
    );
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => {
    const ctx = useContext(TestRouterContext);
    return {
      push: ctx?.push || (() => {}),
      replace: ctx?.replace || (() => {}),
      back: ctx?.back || (() => {}),
      prefetch: () => Promise.resolve(),
    };
  },
  usePathname: () => {
    const ctx = useContext(TestRouterContext);
    return ctx?.pathname || '/';
  },
  useParams: () => {
    const ctx = useContext(TestRouterContext);
    return ctx?.params || {};
  },
  useSearchParams: () => {
    const ctx = useContext(TestRouterContext);
    return ctx?.searchParams || new URLSearchParams();
  },
}));

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.restoreAllMocks();
});
