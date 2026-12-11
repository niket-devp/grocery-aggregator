import { Route, Routes } from 'react-router-dom';
import CustomerLayout from '../layouts/CustomerLayout';
import AdminLayout from '../layouts/AdminLayout';
import ShopkeeperLayout from '../layouts/ShopkeeperLayout';
import DeliveryLayout from '../layouts/DeliveryLayout';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

import HomePage from '../pages/customer/HomePage';
import ProductsPage from '../pages/customer/ProductsPage';
import CartPage from '../pages/customer/CartPage';
import OrdersPage from '../pages/customer/OrdersPage';

import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import ShopkeepersPage from '../pages/admin/ShopkeepersPage';
import MasterProductsPage from '../pages/admin/MasterProductsPage';
import StockMonitorPage from '../pages/admin/StockMonitorPage';
import OrderDispatchPage from '../pages/admin/OrderDispatchPage';
import MarginsPage from '../pages/admin/MarginsPage';
import SalesReportsPage from '../pages/admin/SalesReportsPage';

import ShopkeeperDashboardPage from '../pages/shopkeeper/ShopkeeperDashboardPage';
import ShopRegistrationPage from '../pages/shopkeeper/ShopRegistrationPage';
import CatalogAccessPage from '../pages/shopkeeper/CatalogAccessPage';
import InventoryPricingPage from '../pages/shopkeeper/InventoryPricingPage';
import ShopOrdersPage from '../pages/shopkeeper/ShopOrdersPage';
import ShopReportsPage from '../pages/shopkeeper/ShopReportsPage';

import DeliveryDashboardPage from '../pages/delivery/DeliveryDashboardPage';
import AssignedOrdersPage from '../pages/delivery/AssignedOrdersPage';
import CompletedEarningsPage from '../pages/delivery/CompletedEarningsPage';
import DeliveryProfilePage from '../pages/delivery/DeliveryProfilePage';

import NotFoundPage from '../pages/NotFoundPage';

function AppRouter() {
  return (
    <Routes>
      {/* Customer Storefront & Auth Routes */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Admin Portal Routes */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="shopkeepers" element={<ShopkeepersPage />} />
        <Route path="products" element={<MasterProductsPage />} />
        <Route path="stock" element={<StockMonitorPage />} />
        <Route path="orders" element={<OrderDispatchPage />} />
        <Route path="margins" element={<MarginsPage />} />
        <Route path="reports" element={<SalesReportsPage />} />
      </Route>

      {/* Shopkeeper Portal Routes */}
      <Route path="/shopkeeper" element={<ShopkeeperLayout />}>
        <Route index element={<ShopkeeperDashboardPage />} />
        <Route path="onboarding" element={<ShopRegistrationPage />} />
        <Route path="catalog" element={<CatalogAccessPage />} />
        <Route path="inventory" element={<InventoryPricingPage />} />
        <Route path="orders" element={<ShopOrdersPage />} />
        <Route path="reports" element={<ShopReportsPage />} />
      </Route>

      {/* Delivery Partner Portal Routes */}
      <Route path="/delivery" element={<DeliveryLayout />}>
        <Route index element={<DeliveryDashboardPage />} />
        <Route path="orders" element={<AssignedOrdersPage />} />
        <Route path="earnings" element={<CompletedEarningsPage />} />
        <Route path="profile" element={<DeliveryProfilePage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default AppRouter;
