'use client';

import { useEffect, useState } from 'react';
import {
  buildProductsQueryUrl,
  fetchProductsByPincode,
} from '../api/customerProductsApi';

export function usePincodeProducts({
  pincode,
  q = '',
  category = '',
  unit = '',
  sort = 'lowest_price',
  page = 1,
}) {
  const [state, setState] = useState({
    products: [],
    totalPages: 1,
    totalItems: 0,
    loading: false,
    error: null,
    isPreviewFallback: false,
    queryUrl: '',
  });

  useEffect(() => {
    if (!pincode) {
      setState({
        products: [],
        totalPages: 1,
        totalItems: 0,
        loading: false,
        error: null,
        isPreviewFallback: false,
        queryUrl: '',
      });
      return undefined;
    }

    const controller = new AbortController();
    const queryUrl = buildProductsQueryUrl({ pincode, q, category, unit, sort, page });

    setState((prev) => ({
      ...prev,
      loading: true,
      error: null,
      queryUrl,
    }));

    fetchProductsByPincode({ pincode, q, category, unit, sort, page }, controller.signal)
      .then((result) => {
        setState({
          products: result.products,
          totalPages: result.totalPages,
          totalItems: result.totalItems,
          loading: false,
          error: null,
          isPreviewFallback: result.isPreviewFallback,
          queryUrl: result.url,
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState({
          products: [],
          totalPages: 1,
          totalItems: 0,
          loading: false,
          error: err.message,
          isPreviewFallback: false,
          queryUrl,
        });
      });

    return () => controller.abort();
  }, [pincode, q, category, unit, sort, page]);

  return state;
}
