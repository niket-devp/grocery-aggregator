import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextMemoryRouter } from './NextMemoryRouter';
import ProductCard from '../components/domain/ProductCard';
import ProfilePanel from '../components/domain/ProfilePanel';
import DataTable from '../components/common/DataTable';
import { calculateCartTotals, groupCartByShop } from '../context/CustomerContext';
import { calculateMarginSplit, getStockStatus } from '../context/AdminContext';
import { getShopItemStockStatus } from '../context/ShopkeeperContext';
import TestAppRouter from './TestAppRouter';

describe('Frontend Quality & Edge-Case Verification', () => {
  it('computes cart totals accurately without floating-point drift and splits delivery fees per shop', () => {
    const singleShopBelowFree = calculateCartTotals([
      { id: '1', price: 19.99, mrp: 25.5, quantity: 3, shopName: 'Shop A' },
    ]);
    expect(singleShopBelowFree.itemCount).toBe(3);
    expect(singleShopBelowFree.mrpTotal).toBe(76.5);
    expect(singleShopBelowFree.subtotal).toBe(59.97);
    expect(singleShopBelowFree.discount).toBe(16.53);
    expect(singleShopBelowFree.deliveryFee).toBe(25);
    expect(singleShopBelowFree.total).toBe(84.97);

    const freeShippingOrder = calculateCartTotals([
      { id: '2', price: 499, mrp: 560, quantity: 1, shopName: 'Shop A' },
    ]);
    expect(freeShippingOrder.deliveryFee).toBe(0);
    expect(freeShippingOrder.total).toBe(499);

    const groups = groupCartByShop([
      { id: '1', price: 100, mrp: 120, quantity: 1, shopName: 'Green Valley Mart' },
      { id: '2', price: 200, mrp: 220, quantity: 1, shopName: 'FreshBasket Hub' },
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].deliveryPartner).toBe('Auto-assigned upon acceptance');
    expect(groups[0].totals.deliveryFee).toBe(25);
    expect(groups[1].deliveryPartner).toBe('Auto-assigned upon acceptance');
    expect(groups[1].totals.deliveryFee).toBe(25);
  });

  it('computes margin splits and stock status thresholds accurately', () => {
    const split = calculateMarginSplit(1250, {
      platformPercent: 12,
      shopkeeperPercent: 78,
      deliveryPercent: 10,
    });
    expect(split.platformAmount).toBe(150);
    expect(split.deliveryAmount).toBe(125);
    expect(split.shopkeeperAmount).toBe(975);

    expect(getStockStatus(0, 8)).toBe('out_of_stock');
    expect(getStockStatus(8, 8)).toBe('low_stock');
    expect(getStockStatus(9, 8)).toBe('in_stock');

    expect(getShopItemStockStatus(0, 5)).toBe('out_of_stock');
    expect(getShopItemStockStatus(5, 5)).toBe('low_stock');
    expect(getShopItemStockStatus(6, 5)).toBe('in_stock');
  });

  it('gracefully falls back when ProductCard or ProfilePanel images fail to load', () => {
    render(
      <NextMemoryRouter>
        <ProductCard
          product={{
            id: 'p-img',
            name: 'Milk',
            unit: '1 L',
            price: 60,
            stock: 5,
            imageUrl: 'https://invalid.example.com/broken.png',
            emoji: '🥛',
          }}
        />
        <ProfilePanel
          profile={{
            name: 'Aarav Sharma',
            username: 'aarav_s',
            email: 'aarav@freshcart.in',
            phone: '9876543210',
            address: 'Baner Road',
            photoUrl: 'https://invalid.example.com/avatar.png',
          }}
        />
      </NextMemoryRouter>
    );

    const productImg = screen.getByAltText('Milk');
    fireEvent.error(productImg);
    expect(screen.getByText('🥛')).toBeInTheDocument();

    const profileImg = screen.getByAltText('Aarav Sharma');
    fireEvent.error(profileImg);
    expect(screen.getByText('AS')).toBeInTheDocument();
  });

  it('sorts DataTable strings case-insensitively and numbers numerically', async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        columns={[
          { key: 'name', header: 'Item', sortable: true },
          { key: 'qty', header: 'Qty', sortable: true },
        ]}
        data={[
          { id: 1, name: 'banana', qty: 10 },
          { id: 2, name: 'Apple', qty: 2 },
        ]}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Item' }));
    let rows = screen.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Apple');

    await user.click(screen.getByRole('button', { name: 'Qty' }));
    rows = screen.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('2');
  });

  it('displays warning alerts for inverted date ranges on Admin and Shopkeeper reports', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem('freshcart-admin-auth', 'true');
    window.sessionStorage.setItem(
      'freshcart-shop-access',
      JSON.stringify({
        loggedInShopEmail: 'approved@shop.in',
        shopRequests: [
          { id: 'req-1', owner: 'Owner', email: 'approved@shop.in', status: 'active' },
        ],
      })
    );

    const adminReports = render(
      <NextMemoryRouter initialEntries={['/admin/reports']}>
        <TestAppRouter />
      </NextMemoryRouter>
    );
    await user.type(screen.getByLabelText('From Date'), '2026-12-12');
    await user.type(screen.getByLabelText('To Date'), '2026-12-10');
    expect(screen.getByRole('alert')).toHaveTextContent('From date cannot be later than To date');
    adminReports.unmount();

    render(
      <NextMemoryRouter initialEntries={['/shopkeeper/reports']}>
        <TestAppRouter />
      </NextMemoryRouter>
    );
    await user.type(screen.getByLabelText('From'), '2026-12-12');
    await user.type(screen.getByLabelText('To'), '2026-12-10');
    expect(screen.getByRole('alert')).toHaveTextContent('From date cannot be later than To date');
  }, 15000);

  it('renders key screens across all four portals with zero console errors or warnings', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    window.sessionStorage.setItem('freshcart-admin-auth', 'true');
    window.sessionStorage.setItem(
      'freshcart-shop-access',
      JSON.stringify({
        loggedInShopEmail: 'approved@shop.in',
        shopRequests: [
          { id: 'req-1', owner: 'Owner', email: 'approved@shop.in', status: 'active' },
        ],
      })
    );
    window.sessionStorage.setItem(
      'freshcart-delivery-state',
      JSON.stringify({
        loggedInPartnerEmail: 'rohan.verma@freshcart.in',
        partnerRequests: [
          { id: 'dp-1', name: 'Rohan Verma', email: 'rohan.verma@freshcart.in', status: 'active' },
        ],
      })
    );

    ['/', '/admin', '/shopkeeper', '/delivery'].forEach((route) => {
      const view = render(
        <NextMemoryRouter initialEntries={[route]}>
          <TestAppRouter />
        </NextMemoryRouter>
      );
      view.unmount();
    });

    expect(errSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
