import { useContext } from 'react';
import { TestRouteParamsProvider, TestRouterContext } from './NextMemoryRouter';
import CustomerLayout from '../layouts/CustomerLayout';
import AdminLayout from '../layouts/AdminLayout';
import ShopkeeperLayout from '../layouts/ShopkeeperLayout';
import DeliveryLayout from '../layouts/DeliveryLayout';
import { ShopAccessProvider } from '../context/ShopAccessContext';
import { AdminProvider } from '../context/AdminContext';
import { ShopkeeperProvider } from '../context/ShopkeeperContext';
import { DeliveryProvider } from '../context/DeliveryContext';
import ShopAccessGuard from '../routes/ShopAccessGuard';
import AdminAuthGuard from '../routes/AdminAuthGuard';
import DeliveryAuthGuard from '../routes/DeliveryAuthGuard';

import LoginPage from '../views/auth/LoginPage';
import RegisterPage from '../views/auth/RegisterPage';
import RegisterShopPage from '../views/auth/RegisterShopPage';
import AdminLoginPage from '../views/auth/AdminLoginPage';
import ShopkeeperLoginPage from '../views/auth/ShopkeeperLoginPage';
import DeliveryLoginPage from '../views/auth/DeliveryLoginPage';
import DeliveryRegisterPage from '../views/auth/DeliveryRegisterPage';

import ProductsPage from '../views/customer/ProductsPage';
import ProductDetailsPage from '../views/customer/ProductDetailsPage';
import CartPage from '../views/customer/CartPage';
import CheckoutPage from '../views/customer/CheckoutPage';
import OrderConfirmationPage from '../views/customer/OrderConfirmationPage';
import OrdersPage from '../views/customer/OrdersPage';
import OrderDetailsPage from '../views/customer/OrderDetailsPage';
import ProfilePage from '../views/customer/ProfilePage';
import ProductRatingsPage from '../views/customer/ProductRatingsPage';
import CustomerNotificationsPage from '../views/customer/CustomerNotificationsPage';

import AdminDashboardPage from '../views/admin/AdminDashboardPage';
import ShopkeepersPage from '../views/admin/ShopkeepersPage';
import DeliveryPartnersPage from '../views/admin/DeliveryPartnersPage';
import MasterProductsPage from '../views/admin/MasterProductsPage';
import StockMonitorPage from '../views/admin/StockMonitorPage';
import LowStockNotificationsPage from '../views/admin/LowStockNotificationsPage';
import OrderDispatchPage from '../views/admin/OrderDispatchPage';
import MarginsPage from '../views/admin/MarginsPage';
import SalesReportsPage from '../views/admin/SalesReportsPage';
import AdminProfilePage from '../views/admin/AdminProfilePage';

import ShopkeeperDashboardPage from '../views/shopkeeper/ShopkeeperDashboardPage';
import ShopRegistrationPage from '../views/shopkeeper/ShopRegistrationPage';
import ShopProfilePage from '../views/shopkeeper/ShopProfilePage';
import ProductRequestPage from '../views/shopkeeper/ProductRequestPage';
import CatalogAccessPage from '../views/shopkeeper/CatalogAccessPage';
import MyProductsPage from '../views/shopkeeper/MyProductsPage';
import PriceDiscountPage from '../views/shopkeeper/PriceDiscountPage';
import InventoryPricingPage from '../views/shopkeeper/InventoryPricingPage';
import ShopOrdersPage from '../views/shopkeeper/ShopOrdersPage';
import OrderPackingPage from '../views/shopkeeper/OrderPackingPage';
import ShopkeeperNotificationsPage from '../views/shopkeeper/ShopkeeperNotificationsPage';
import ShopReportsPage from '../views/shopkeeper/ShopReportsPage';

import DeliveryDashboardPage from '../views/delivery/DeliveryDashboardPage';
import AssignedOrdersPage from '../views/delivery/AssignedOrdersPage';
import DeliveryOrderDetailsPage from '../views/delivery/DeliveryOrderDetailsPage';
import PickupConfirmationPage from '../views/delivery/PickupConfirmationPage';
import DeliveryConfirmationPage from '../views/delivery/DeliveryConfirmationPage';
import CompletedHistoryPage from '../views/delivery/CompletedHistoryPage';
import CompletedEarningsPage from '../views/delivery/CompletedEarningsPage';
import DeliveryProfilePage from '../views/delivery/DeliveryProfilePage';

import NotFoundPage from '../views/NotFoundPage';

function matchPath(pattern, pathname) {
  const pSegs = pattern.split('/').filter(Boolean);
  const aSegs = pathname.split('/').filter(Boolean);
  if (pSegs.length !== aSegs.length) return null;
  const params = {};
  for (let i = 0; i < pSegs.length; i += 1) {
    if (pSegs[i].startsWith(':')) {
      params[pSegs[i].slice(1)] = decodeURIComponent(aSegs[i]);
    } else if (pSegs[i] !== aSegs[i]) {
      return null;
    }
  }
  return params;
}

const ROUTES = [
  ['/', () => <CustomerLayout><ProductsPage /></CustomerLayout>],
  ['/products', () => <CustomerLayout><ProductsPage /></CustomerLayout>],
  ['/products/:productId', () => <CustomerLayout><ProductDetailsPage /></CustomerLayout>],
  ['/cart', () => <CustomerLayout><CartPage /></CustomerLayout>],
  ['/checkout', () => <CustomerLayout><CheckoutPage /></CustomerLayout>],
  ['/order-confirmation/:orderId', () => <CustomerLayout><OrderConfirmationPage /></CustomerLayout>],
  ['/orders', () => <CustomerLayout><OrdersPage /></CustomerLayout>],
  ['/orders/:orderId', () => <CustomerLayout><OrderDetailsPage /></CustomerLayout>],
  ['/profile', () => <CustomerLayout><ProfilePage /></CustomerLayout>],
  ['/notifications', () => <CustomerLayout><CustomerNotificationsPage /></CustomerLayout>],
  ['/ratings', () => <CustomerLayout><ProductRatingsPage /></CustomerLayout>],
  ['/login', () => <CustomerLayout><LoginPage /></CustomerLayout>],
  ['/register', () => <CustomerLayout><RegisterPage /></CustomerLayout>],
  ['/register-shop', () => <CustomerLayout><RegisterShopPage /></CustomerLayout>],
  ['/delivery/register', () => <CustomerLayout><DeliveryRegisterPage /></CustomerLayout>],

  ['/admin/login', () => <AdminLoginPage />],
  ['/admin', () => <AdminAuthGuard><AdminLayout><AdminDashboardPage /></AdminLayout></AdminAuthGuard>],
  ['/admin/shopkeepers', () => <AdminAuthGuard><AdminLayout><ShopkeepersPage /></AdminLayout></AdminAuthGuard>],
  ['/admin/delivery-partners', () => <AdminAuthGuard><AdminLayout><DeliveryPartnersPage /></AdminLayout></AdminAuthGuard>],
  ['/admin/products', () => <AdminAuthGuard><AdminLayout><MasterProductsPage /></AdminLayout></AdminAuthGuard>],
  ['/admin/stock', () => <AdminAuthGuard><AdminLayout><StockMonitorPage /></AdminLayout></AdminAuthGuard>],
  ['/admin/notifications', () => <AdminAuthGuard><AdminLayout><LowStockNotificationsPage /></AdminLayout></AdminAuthGuard>],
  ['/admin/orders', () => <AdminAuthGuard><AdminLayout><OrderDispatchPage /></AdminLayout></AdminAuthGuard>],
  ['/admin/margins', () => <AdminAuthGuard><AdminLayout><MarginsPage /></AdminLayout></AdminAuthGuard>],
  ['/admin/reports', () => <AdminAuthGuard><AdminLayout><SalesReportsPage /></AdminLayout></AdminAuthGuard>],
  ['/admin/profile', () => <AdminAuthGuard><AdminLayout><AdminProfilePage /></AdminLayout></AdminAuthGuard>],

  ['/shopkeeper/login', () => <ShopkeeperLoginPage />],
  ['/shopkeeper', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><ShopkeeperDashboardPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/onboarding', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><ShopRegistrationPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/profile', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><ShopProfilePage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/product-requests', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><ProductRequestPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/catalog', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><CatalogAccessPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/my-products', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><MyProductsPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/pricing', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><PriceDiscountPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/inventory', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><InventoryPricingPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/orders', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><ShopOrdersPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/packing', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><OrderPackingPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/notifications', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><ShopkeeperNotificationsPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],
  ['/shopkeeper/reports', () => <ShopAccessGuard><ShopkeeperProvider><ShopkeeperLayout><ShopReportsPage /></ShopkeeperLayout></ShopkeeperProvider></ShopAccessGuard>],

  ['/delivery/login', () => <DeliveryLoginPage />],
  ['/delivery', () => <DeliveryAuthGuard><DeliveryLayout><DeliveryDashboardPage /></DeliveryLayout></DeliveryAuthGuard>],
  ['/delivery/orders', () => <DeliveryAuthGuard><DeliveryLayout><AssignedOrdersPage /></DeliveryLayout></DeliveryAuthGuard>],
  ['/delivery/orders/:orderId', () => <DeliveryAuthGuard><DeliveryLayout><DeliveryOrderDetailsPage /></DeliveryLayout></DeliveryAuthGuard>],
  ['/delivery/pickup', () => <DeliveryAuthGuard><DeliveryLayout><PickupConfirmationPage /></DeliveryLayout></DeliveryAuthGuard>],
  ['/delivery/pickup/:orderId', () => <DeliveryAuthGuard><DeliveryLayout><PickupConfirmationPage /></DeliveryLayout></DeliveryAuthGuard>],
  ['/delivery/complete', () => <DeliveryAuthGuard><DeliveryLayout><DeliveryConfirmationPage /></DeliveryLayout></DeliveryAuthGuard>],
  ['/delivery/complete/:orderId', () => <DeliveryAuthGuard><DeliveryLayout><DeliveryConfirmationPage /></DeliveryLayout></DeliveryAuthGuard>],
  ['/delivery/history', () => <DeliveryAuthGuard><DeliveryLayout><CompletedHistoryPage /></DeliveryLayout></DeliveryAuthGuard>],
  ['/delivery/earnings', () => <DeliveryAuthGuard><DeliveryLayout><CompletedEarningsPage /></DeliveryLayout></DeliveryAuthGuard>],
  ['/delivery/profile', () => <DeliveryAuthGuard><DeliveryLayout><DeliveryProfilePage /></DeliveryLayout></DeliveryAuthGuard>],
];

function RouteSwitch() {
  const ctx = useContext(TestRouterContext);
  const pathname = ctx?.pathname || '/';

  for (const [pattern, renderElement] of ROUTES) {
    const matched = matchPath(pattern, pathname);
    if (matched !== null) {
      return <TestRouteParamsProvider params={matched}>{renderElement()}</TestRouteParamsProvider>;
    }
  }

  return <NotFoundPage />;
}

export default function TestAppRouter() {
  return (
    <ShopAccessProvider>
      <AdminProvider>
        <DeliveryProvider>
          <RouteSwitch />
        </DeliveryProvider>
      </AdminProvider>
    </ShopAccessProvider>
  );
}
