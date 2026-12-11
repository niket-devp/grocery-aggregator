import { Route, Routes } from 'react-router-dom';
import CustomerLayout from '../layouts/CustomerLayout';
import AdminLayout from '../layouts/AdminLayout';
import ShopkeeperLayout from '../layouts/ShopkeeperLayout';
import DeliveryLayout from '../layouts/DeliveryLayout';
import { ShopAccessProvider } from '../context/ShopAccessContext';
import { AdminProvider } from '../context/AdminContext';
import { ShopkeeperProvider } from '../context/ShopkeeperContext';
import ShopAccessGuard from './ShopAccessGuard';
import AdminAuthGuard from './AdminAuthGuard';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import RegisterShopPage from '../pages/auth/RegisterShopPage';
import AdminLoginPage from '../pages/auth/AdminLoginPage';
import ShopkeeperLoginPage from '../pages/auth/ShopkeeperLoginPage';

import HomePage from '../pages/customer/HomePage';
import CategoriesPage from '../pages/customer/CategoriesPage';
import ProductsPage from '../pages/customer/ProductsPage';
import ProductDetailsPage from '../pages/customer/ProductDetailsPage';
import CartPage from '../pages/customer/CartPage';
import CheckoutPage from '../pages/customer/CheckoutPage';
import OrderConfirmationPage from '../pages/customer/OrderConfirmationPage';
import OrdersPage from '../pages/customer/OrdersPage';
import OrderDetailsPage from '../pages/customer/OrderDetailsPage';
import ProfilePage from '../pages/customer/ProfilePage';
import ProductRatingsPage from '../pages/customer/ProductRatingsPage';
import CustomerNotificationsPage from '../pages/customer/CustomerNotificationsPage';

import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import ShopkeepersPage from '../pages/admin/ShopkeepersPage';
import MasterProductsPage from '../pages/admin/MasterProductsPage';
import StockMonitorPage from '../pages/admin/StockMonitorPage';
import LowStockNotificationsPage from '../pages/admin/LowStockNotificationsPage';
import OrderDispatchPage from '../pages/admin/OrderDispatchPage';
import OrderReassignmentPage from '../pages/admin/OrderReassignmentPage';
import DeliveryAssignmentPage from '../pages/admin/DeliveryAssignmentPage';
import MarginsPage from '../pages/admin/MarginsPage';
import SalesReportsPage from '../pages/admin/SalesReportsPage';

import ShopkeeperDashboardPage from '../pages/shopkeeper/ShopkeeperDashboardPage';
import ShopRegistrationPage from '../pages/shopkeeper/ShopRegistrationPage';
import ShopProfilePage from '../pages/shopkeeper/ShopProfilePage';
import ProductRequestPage from '../pages/shopkeeper/ProductRequestPage';
import CatalogAccessPage from '../pages/shopkeeper/CatalogAccessPage';
import MyProductsPage from '../pages/shopkeeper/MyProductsPage';
import PriceDiscountPage from '../pages/shopkeeper/PriceDiscountPage';
import InventoryPricingPage from '../pages/shopkeeper/InventoryPricingPage';
import ShopOrdersPage from '../pages/shopkeeper/ShopOrdersPage';
import OrderPackingPage from '../pages/shopkeeper/OrderPackingPage';
import ShopReportsPage from '../pages/shopkeeper/ShopReportsPage';

import DeliveryDashboardPage from '../pages/delivery/DeliveryDashboardPage';
import AssignedOrdersPage from '../pages/delivery/AssignedOrdersPage';
import CompletedEarningsPage from '../pages/delivery/CompletedEarningsPage';
import DeliveryProfilePage from '../pages/delivery/DeliveryProfilePage';

import NotFoundPage from '../pages/NotFoundPage';

function AppRouter() {
  return (
    <ShopAccessProvider>
      <AdminProvider>
        <Routes>
          {/* Customer Storefront & Auth Routes */}
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:productId" element={<ProductDetailsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/notifications" element={<CustomerNotificationsPage />} />
            <Route path="/ratings" element={<ProductRatingsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/register-shop" element={<RegisterShopPage />} />
          </Route>

          {/* Admin Auth & Protected Portal Routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminAuthGuard />}>
            <Route element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="shopkeepers" element={<ShopkeepersPage />} />
              <Route path="products" element={<MasterProductsPage />} />
              <Route path="stock" element={<StockMonitorPage />} />
              <Route path="notifications" element={<LowStockNotificationsPage />} />
              <Route path="orders" element={<OrderDispatchPage />} />
              <Route path="reassignment" element={<OrderReassignmentPage />} />
              <Route path="delivery-assignment" element={<DeliveryAssignmentPage />} />
              <Route path="margins" element={<MarginsPage />} />
              <Route path="reports" element={<SalesReportsPage />} />
            </Route>
          </Route>

          {/* Shopkeeper Auth & Protected Portal Routes (Locked until logged in & Admin approved) */}
          <Route path="/shopkeeper/login" element={<ShopkeeperLoginPage />} />
          <Route path="/shopkeeper" element={<ShopAccessGuard />}>
            <Route
              element={
                <ShopkeeperProvider>
                  <ShopkeeperLayout />
                </ShopkeeperProvider>
              }
            >
              <Route index element={<ShopkeeperDashboardPage />} />
              <Route path="onboarding" element={<ShopRegistrationPage />} />
              <Route path="profile" element={<ShopProfilePage />} />
              <Route path="product-requests" element={<ProductRequestPage />} />
              <Route path="catalog" element={<CatalogAccessPage />} />
              <Route path="my-products" element={<MyProductsPage />} />
              <Route path="pricing" element={<PriceDiscountPage />} />
              <Route path="inventory" element={<InventoryPricingPage />} />
              <Route path="orders" element={<ShopOrdersPage />} />
              <Route path="packing" element={<OrderPackingPage />} />
              <Route path="reports" element={<ShopReportsPage />} />
            </Route>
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
      </AdminProvider>
    </ShopAccessProvider>
  );
}

export default AppRouter;
